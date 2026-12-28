import { describe, expect, it } from "vitest";

import { addMonthsISO, diffDays, formatDatePT, isValidISODate, todayISO, todayLocalISO } from "./dates";

describe("isValidISODate", () => {
  it("aceita datas de calendário reais", () => {
    expect(isValidISODate("2026-12-28")).toBe(true);
    expect(isValidISODate("2028-02-29")).toBe(true);
    expect(isValidISODate("2000-01-01")).toBe(true);
  });

  it("rejeita datas impossíveis ou formatos errados", () => {
    expect(isValidISODate("2026-02-30")).toBe(false);
    expect(isValidISODate("2027-02-29")).toBe(false);
    expect(isValidISODate("2026-13-01")).toBe(false);
    expect(isValidISODate("2026-00-10")).toBe(false);
    expect(isValidISODate("28/12/2026")).toBe(false);
    expect(isValidISODate("2026-1-5")).toBe(false);
    expect(isValidISODate("")).toBe(false);
  });
});

describe("addMonthsISO", () => {
  it("soma meses simples", () => {
    expect(addMonthsISO("2026-12-28", 12)).toBe("2027-12-28");
    expect(addMonthsISO("2026-12-28", 6)).toBe("2027-06-28");
    expect(addMonthsISO("2026-01-15", 1)).toBe("2026-02-15");
  });

  it("ajusta o dia quando o mês de destino é mais curto", () => {
    expect(addMonthsISO("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonthsISO("2028-01-31", 1)).toBe("2028-02-29");
    expect(addMonthsISO("2026-03-31", 1)).toBe("2026-04-30");
    expect(addMonthsISO("2026-08-31", 6)).toBe("2027-02-28");
  });

  it("retorna null para datas ou intervalos inválidos", () => {
    expect(addMonthsISO("2026-02-30", 1)).toBeNull();
    expect(addMonthsISO("2026-12-28", 0)).toBeNull();
    expect(addMonthsISO("2026-12-28", -3)).toBeNull();
  });
});

describe("diffDays", () => {
  it("calcula a diferença em dias entre duas datas", () => {
    expect(diffDays("2026-12-28", "2027-06-28")).toBe(182);
    expect(diffDays("2027-06-28", "2026-12-28")).toBe(-182);
    expect(diffDays("2026-12-28", "2026-12-28")).toBe(0);
    expect(diffDays("2026-02-28", "2026-03-01")).toBe(1);
  });

  it("retorna null com datas inválidas", () => {
    expect(diffDays("2026-02-30", "2026-03-01")).toBeNull();
  });
});

describe("todayISO", () => {
  it("respeita o fuso horário informado (limite do dia)", () => {
    // 02:00 de 29/12 em UTC = 23:00 de 28/12 em Brasília
    const instant = new Date("2026-12-29T02:00:00Z");
    expect(todayISO("UTC", instant)).toBe("2026-12-29");
    expect(todayISO("America/Sao_Paulo", instant)).toBe("2026-12-28");
  });

  it("cai para UTC com fuso inválido", () => {
    const instant = new Date("2026-12-29T02:00:00Z");
    expect(todayISO("Fuso/Inexistente", instant)).toBe("2026-12-29");
  });
});

describe("todayLocalISO", () => {
  it("usa o relógio local", () => {
    const local = new Date(2026, 11, 28, 10, 0, 0);
    expect(todayLocalISO(local)).toBe("2026-12-28");
  });
});

describe("formatDatePT", () => {
  it("formata no padrão brasileiro", () => {
    expect(formatDatePT("2027-06-28")).toBe("28/06/2027");
    expect(formatDatePT("2026-01-05")).toBe("05/01/2026");
  });
});
