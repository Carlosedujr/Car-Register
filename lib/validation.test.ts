import { describe, expect, it } from "vitest";

import { findKmWarning, parseMaintenance, parseVehicle } from "./validation";
import type { Maintenance } from "./types";

const MAX_DATE = "2026-12-28";

describe("parseVehicle", () => {
  it("aceita um veículo completo", () => {
    const result = parseVehicle({ name: " Meu Civic ", brand: "Honda", model: "Civic", year: "2020", current_km: "85000" });
    expect(result).toEqual({
      ok: true,
      data: { name: "Meu Civic", brand: "Honda", model: "Civic", year: 2020, current_km: 85000 },
    });
  });

  it("ano e quilometragem são opcionais", () => {
    const result = parseVehicle({ name: "Meu Civic", brand: "Honda", model: "Civic", year: "", current_km: "" });
    expect(result).toEqual({
      ok: true,
      data: { name: "Meu Civic", brand: "Honda", model: "Civic", year: null, current_km: null },
    });
  });

  it("exige nome, marca e modelo com mensagens por campo", () => {
    const result = parseVehicle({ name: "", brand: "   ", model: "Civic", year: "", current_km: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.name).toBe("Informe o nome do veículo.");
      expect(result.fieldErrors.brand).toBe("Informe a marca.");
      expect(result.fieldErrors.model).toBeUndefined();
    }
  });

  it("rejeita ano e quilometragem inválidos", () => {
    const badYear = parseVehicle({ name: "A", brand: "B", model: "C", year: "20", current_km: "" });
    const futureYear = parseVehicle({ name: "A", brand: "B", model: "C", year: "2099", current_km: "" });
    const badKm = parseVehicle({ name: "A", brand: "B", model: "C", year: "", current_km: "-5" });
    const decimalKm = parseVehicle({ name: "A", brand: "B", model: "C", year: "", current_km: "10.5" });
    expect(badYear.ok ? "" : badYear.fieldErrors.year).toBe("Informe o ano com 4 dígitos (ex.: 2020).");
    expect(futureYear.ok ? "" : futureYear.fieldErrors.year).toMatch(/entre 1900 e/);
    expect(badKm.ok ? "" : badKm.fieldErrors.current_km).toBe("Informe a quilometragem apenas com números.");
    expect(decimalKm.ok ? "" : decimalKm.fieldErrors.current_km).toBe("Informe a quilometragem apenas com números.");
  });
});

describe("parseMaintenance", () => {
  const valid = {
    service: "Troca de óleo",
    performed_on: "2026-12-20",
    km: "101500",
    interval_months: "6",
    interval_km: "",
    cost: "250,50",
    notes: " Filtro trocado ",
  };

  it("aceita uma manutenção válida com um único intervalo", () => {
    expect(parseMaintenance(valid, { maxDate: MAX_DATE })).toEqual({
      ok: true,
      data: {
        service: "Troca de óleo",
        performed_on: "2026-12-20",
        km: 101500,
        interval_months: 6,
        interval_km: null,
        cost: 250.5,
        notes: "Filtro trocado",
      },
    });
  });

  it("aceita custo com ponto e notas vazias", () => {
    const result = parseMaintenance({ ...valid, cost: "120.00", notes: "" }, { maxDate: MAX_DATE });
    expect(result.ok && result.data.cost).toBe(120);
    expect(result.ok && result.data.notes).toBeNull();
  });

  it("exige pelo menos uma dimensão de intervalo", () => {
    const result = parseMaintenance({ ...valid, interval_months: "", interval_km: "" }, { maxDate: MAX_DATE });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors.interval_months).toMatch(/pelo menos um/);
  });

  it("rejeita intervalos zerados ou negativos", () => {
    expect(parseMaintenance({ ...valid, interval_months: "0" }, { maxDate: MAX_DATE }).ok).toBe(false);
    expect(parseMaintenance({ ...valid, interval_km: "-10" }, { maxDate: MAX_DATE }).ok).toBe(false);
  });

  it("rejeita data inválida ou futura", () => {
    const invalid = parseMaintenance({ ...valid, performed_on: "2026-02-30" }, { maxDate: MAX_DATE });
    const future = parseMaintenance({ ...valid, performed_on: "2026-12-29" }, { maxDate: MAX_DATE });
    expect(invalid.ok ? "" : invalid.fieldErrors.performed_on).toBe("Informe uma data válida.");
    expect(future.ok ? "" : future.fieldErrors.performed_on).toBe("A data não pode ser futura.");
  });

  it("rejeita quilometragem vazia ou negativa", () => {
    const empty = parseMaintenance({ ...valid, km: "" }, { maxDate: MAX_DATE });
    const negative = parseMaintenance({ ...valid, km: "-1" }, { maxDate: MAX_DATE });
    expect(empty.ok ? "" : empty.fieldErrors.km).toBe("Informe a quilometragem apenas com números.");
    expect(negative.ok ? "" : negative.fieldErrors.km).toBe("Informe a quilometragem apenas com números.");
  });

  it("rejeita custo inválido", () => {
    const result = parseMaintenance({ ...valid, cost: "R$ 250" }, { maxDate: MAX_DATE });
    expect(result.ok ? "" : result.fieldErrors.cost).toMatch(/Informe o custo apenas com números/);
  });

  it("exige o serviço", () => {
    const result = parseMaintenance({ ...valid, service: "  " }, { maxDate: MAX_DATE });
    expect(result.ok ? "" : result.fieldErrors.service).toBe("Informe o serviço realizado (ex.: Troca de óleo).");
  });
});

describe("findKmWarning", () => {
  const records: Maintenance[] = [
    {
      id: "old",
      vehicle_id: "v1",
      service: "A",
      performed_on: "2026-01-01",
      km: 60_000,
      interval_months: 12,
      interval_km: null,
      cost: null,
      notes: null,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
    {
      id: "latest",
      vehicle_id: "v1",
      service: "B",
      performed_on: "2026-06-01",
      km: 90_000,
      interval_months: 12,
      interval_km: null,
      cost: null,
      notes: null,
      created_at: "2026-06-01T00:00:00Z",
      updated_at: "2026-06-01T00:00:00Z",
    },
  ];

  it("avisa quando a quilometragem é menor que a do registro mais recente", () => {
    expect(findKmWarning(12_000, records)).toBe(
      "A quilometragem informada (12.000 km) é menor que a do registro mais recente (01/06/2026: 90.000 km). Confira se está correta.",
    );
  });

  it("não avisa quando a quilometragem é igual ou maior", () => {
    expect(findKmWarning(90_000, records)).toBeNull();
    expect(findKmWarning(95_000, records)).toBeNull();
  });

  it("ignora o próprio registro durante a edição e listas vazias", () => {
    // Editando "latest": a comparação passa a ser com "old" (60.000 km).
    expect(findKmWarning(70_000, records, "latest")).toBeNull();
    expect(findKmWarning(70_000, records)).not.toBeNull();
    expect(findKmWarning(50_000, [])).toBeNull();
  });
});
