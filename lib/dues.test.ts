import { describe, expect, it } from "vitest";

import {
  computeDue,
  computeUpcoming,
  describeDays,
  describeKm,
  isNewer,
  normalizeService,
  sortHistory,
  sortByUrgency,
  describePending,
} from "./dues";
import type { Maintenance } from "./types";

const TODAY = "2026-12-28";

function record(overrides: Partial<Maintenance> & Pick<Maintenance, "id">): Maintenance {
  return {
    vehicle_id: "v1",
    service: "Serviço",
    performed_on: "2026-06-28",
    km: 100_000,
    interval_months: 12,
    interval_km: 10_000,
    cost: null,
    notes: null,
    created_at: "2026-06-28T12:00:00Z",
    updated_at: "2026-06-28T12:00:00Z",
    ...overrides,
  };
}

describe("normalizeService", () => {
  it("ignora maiúsculas, acentos e espaços extras", () => {
    expect(normalizeService("  Troca de Óleo ")).toBe("troca de oleo");
    expect(normalizeService("troca   de oleo")).toBe("troca de oleo");
    expect(normalizeService("Pneus")).toBe("pneus");
  });
});

describe("isNewer", () => {
  it("prefere a data mais recente, depois a maior quilometragem, depois a criação", () => {
    expect(isNewer(record({ id: "a", performed_on: "2026-07-01" }), record({ id: "b", performed_on: "2026-06-01" }))).toBe(true);
    expect(isNewer(record({ id: "a", km: 90_000 }), record({ id: "b", km: 95_000 }))).toBe(false);
    expect(
      isNewer(
        record({ id: "a", created_at: "2026-06-28T13:00:00Z" }),
        record({ id: "b", created_at: "2026-06-28T12:00:00Z" }),
      ),
    ).toBe(true);
  });
});

describe("computeDue", () => {
  const base = { service: "Troca de óleo", performed_on: "2026-12-28", km: 100_000 };

  it("calcula data e km previstos a partir do registro", () => {
    const due = computeDue({ ...base, interval_months: 6, interval_km: 5_000 }, TODAY, 95_000);
    expect(due.dueDate).toBe("2027-06-28");
    expect(due.dueKm).toBe(105_000);
    expect(due.daysLeft).toBe(182);
    expect(due.kmLeft).toBe(10_000);
    expect(due.status).toBe("ok");
  });

  it("marca 'Próxima' quando faltam até 30 dias", () => {
    const due = computeDue({ ...base, interval_months: 1, interval_km: null }, "2027-01-20", null);
    expect(due.daysLeft).toBe(8);
    expect(due.status).toBe("upcoming");
  });

  it("marca 'Próxima' quando faltam até 1.000 km", () => {
    const due = computeDue({ ...base, interval_months: 12, interval_km: 10_000 }, TODAY, 109_500);
    expect(due.kmLeft).toBe(500);
    expect(due.status).toBe("upcoming");
  });

  it("marca 'Atrasada' quando a data prevista passou", () => {
    const due = computeDue({ ...base, interval_months: 1, interval_km: null }, "2027-01-30", null);
    expect(due.daysLeft).toBe(-2);
    expect(due.status).toBe("late");
  });

  it("marca 'Atrasada' quando a quilometragem atual alcançou a km prevista", () => {
    expect(computeDue({ ...base, interval_months: null, interval_km: 5_000 }, TODAY, 105_000).status).toBe("late");
    expect(computeDue({ ...base, interval_months: null, interval_km: 5_000 }, TODAY, 105_900).status).toBe("late");
  });

  it("trata 'vence hoje' como Próxima, não como atrasada", () => {
    const due = computeDue({ ...base, performed_on: "2026-06-28", interval_months: 6, interval_km: null }, TODAY, null);
    expect(due.daysLeft).toBe(0);
    expect(due.status).toBe("upcoming");
  });

  it("com as duas dimensões, considera a mais próxima de vencer", () => {
    const due = computeDue({ ...base, interval_months: 12, interval_km: 1_000 }, TODAY, 100_500);
    expect(due.daysLeft).toBe(365);
    expect(due.kmLeft).toBe(500);
    expect(due.status).toBe("upcoming");
  });

  it("com atraso em uma dimensão, fica 'Atrasada' mesmo com a outra em dia", () => {
    const due = computeDue({ ...base, performed_on: "2025-12-28", interval_months: 6, interval_km: 100_000 }, TODAY, 20_000);
    expect(due.status).toBe("late");
    expect(due.progress).toBeGreaterThanOrEqual(1);
  });

  it("avalia só a dimensão informada", () => {
    const onlyDate = computeDue({ ...base, interval_months: 12, interval_km: null }, TODAY, null);
    expect(onlyDate.dueKm).toBeNull();
    expect(onlyDate.kmLeft).toBeNull();
    expect(onlyDate.status).toBe("ok");

    const onlyKm = computeDue({ ...base, interval_months: null, interval_km: 10_000 }, TODAY, 110_000);
    expect(onlyKm.dueDate).toBeNull();
    expect(onlyKm.daysLeft).toBeNull();
    expect(onlyKm.status).toBe("late");
  });

  it("sem quilometragem atual do veículo, avalia apenas o tempo", () => {
    const due = computeDue({ ...base, interval_months: 12, interval_km: 10_000 }, TODAY, null);
    expect(due.kmLeft).toBeNull();
    expect(due.status).toBe("ok");
  });

  it("registra a fração consumida do intervalo", () => {
    const half = computeDue({ ...base, performed_on: "2026-06-28", interval_months: 12, interval_km: null }, TODAY, null);
    expect(half.progress).toBeCloseTo(0.5, 2);
    const byKm = computeDue({ ...base, interval_months: null, interval_km: 10_000 }, TODAY, 102_500);
    expect(byKm.progress).toBeCloseTo(0.25, 2);
  });
});

describe("computeUpcoming", () => {
  it("usa apenas o registro mais recente de cada serviço", () => {
    const records = [
      record({ id: "old", service: "Troca de óleo", performed_on: "2025-12-28", km: 80_000, interval_months: 12 }),
      record({ id: "new", service: "Troca de óleo", performed_on: "2026-12-20", km: 101_500, interval_months: 6 }),
      record({ id: "tires", service: "Pneus", performed_on: "2026-01-10", km: 90_000, interval_months: null, interval_km: 20_000 }),
    ];
    const upcoming = computeUpcoming(records, TODAY, 102_000);
    expect(upcoming.map((u) => u.recordId).sort()).toEqual(["new", "tires"]);
    const oil = upcoming.find((u) => u.recordId === "new");
    expect(oil?.dueDate).toBe("2027-06-20");
    expect(oil?.lastKm).toBe(101_500);
  });

  it("agrupa o mesmo serviço mesmo com maiúsculas ou acentos diferentes", () => {
    const records = [
      record({ id: "a", service: "Troca de óleo", performed_on: "2026-11-01", interval_months: 6 }),
      record({ id: "b", service: "troca de oleo", performed_on: "2026-12-01", interval_months: 6 }),
    ];
    expect(computeUpcoming(records, TODAY, null)).toHaveLength(1);
    expect(computeUpcoming(records, TODAY, null)[0].recordId).toBe("b");
  });

  it("ordena por urgência: Atrasada, Próxima e Em dia; dentro do grupo, o mais avançado primeiro", () => {
    const records = [
      record({ id: "ok-far", service: "Revisão", performed_on: "2026-12-01", interval_months: 12 }),
      record({ id: "ok-near", service: "Filtro", performed_on: "2025-12-28", interval_months: 24 }),
      record({ id: "up-60d", service: "Alinhamento", performed_on: "2026-06-28", interval_months: 12 }),
      record({ id: "up-10d", service: "Freios", performed_on: "2026-07-08", interval_months: 6 }),
      record({ id: "late-2d", service: "Correia", performed_on: "2026-06-26", interval_months: 6 }),
      record({ id: "late-40d", service: "Bateria", performed_on: "2025-11-18", interval_months: 12 }),
    ];
    expect(computeUpcoming(records, TODAY, null).map((u) => u.recordId)).toEqual([
      "late-40d",
      "late-2d",
      "up-10d",
      "up-60d",
      "ok-near",
      "ok-far",
    ]);
  });

  it("retorna lista vazia sem registros", () => {
    expect(computeUpcoming([], TODAY, 50_000)).toEqual([]);
  });
});

describe("sortByUrgency", () => {
  it("não modifica a lista original", () => {
    const items = computeUpcoming(
      [
        record({ id: "a", service: "A", performed_on: "2026-01-01", interval_months: 12 }),
        record({ id: "b", service: "B", performed_on: "2026-06-01", interval_months: 12 }),
      ],
      TODAY,
      null,
    );
    const copy = [...items];
    sortByUrgency(items);
    expect(items).toEqual(copy);
  });
});

describe("sortHistory", () => {
  it("ordena do mais recente para o mais antigo", () => {
    const sorted = sortHistory([
      record({ id: "old", service: "A", performed_on: "2025-01-05", km: 60_000 }),
      record({ id: "mid", service: "B", performed_on: "2026-05-05", km: 90_000 }),
      record({ id: "same-day-high-km", service: "C", performed_on: "2026-05-05", km: 90_500 }),
      record({ id: "new", service: "D", performed_on: "2026-12-01", km: 100_000 }),
    ]);
    expect(sorted.map((r) => r.id)).toEqual(["new", "same-day-high-km", "mid", "old"]);
  });
});

describe("describeDays / describeKm", () => {
  it("descreve dias restantes e atraso", () => {
    expect(describeDays(182)).toBe("faltam 182 dias");
    expect(describeDays(1)).toBe("faltam 1 dia");
    expect(describeDays(0)).toBe("vence hoje");
    expect(describeDays(-1)).toBe("atrasada 1 dia");
    expect(describeDays(-15)).toBe("atrasada 15 dias");
  });

  it("descreve quilometragem restante e excedida", () => {
    expect(describeKm(5_000)).toBe("faltam 5.000 km");
    expect(describeKm(1)).toBe("faltam 1 km");
    expect(describeKm(0)).toBe("quilometragem prevista atingida");
    expect(describeKm(-300)).toBe("ultrapassou 300 km");
  });
});

describe("describePending", () => {
  it("não conta serviços em dia como pendentes", () => {
    expect(describePending([{ status: "late" }, { status: "upcoming" }, { status: "ok" }])).toBe(
      "2 manutenções pendentes (1 atrasada)",
    );
    expect(describePending([{ status: "ok" }])).toBe("Tudo em dia");
    expect(describePending([])).toBe("Nenhum prazo definido");
  });
});
