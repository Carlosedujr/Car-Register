/**
 * Datas no formato ISO (AAAA-MM-DD), tratadas sempre em UTC puro.
 * Assim não há deslocamento de dia por fuso horário (ex.: 28/12 virar 27/12).
 */

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 86_400_000;

interface YMD {
  y: number;
  m: number;
  d: number;
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** Dias do mês (usando o truque do dia 0 do mês seguinte). */
function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Valida uma data de calendário real (rejeita 2026-02-30, 2026-13-01 etc.). */
export function parseISODate(value: string): YMD | null {
  const match = ISO_DATE.exec(value);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (m < 1 || m > 12 || d < 1 || d > daysInMonth(y, m)) return null;
  return { y, m, d };
}

export function isValidISODate(value: string): boolean {
  return parseISODate(value) !== null;
}

export function toISODate(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, "0")}-${pad(m)}-${pad(d)}`;
}

function utcToday(now: Date): string {
  return toISODate(now.getUTCFullYear(), now.getUTCMonth() + 1, now.getUTCDate());
}

/** Data de hoje (AAAA-MM-DD) em um fuso IANA; cai para UTC se o fuso for inválido. */
export function todayISO(timeZone: string, now: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(now);
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
    const iso = toISODate(Number(get("year")), Number(get("month")), Number(get("day")));
    return isValidISODate(iso) ? iso : utcToday(now);
  } catch {
    return utcToday(now);
  }
}

/** Data de hoje no relógio local do navegador (para campos de formulário). */
export function todayLocalISO(now: Date = new Date()): string {
  return toISODate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/**
 * Soma meses com ajuste de fim de mês — 31/01 + 1 mês = 28/02 (ou 29/02 em ano
 * bissexto) — o mesmo comportamento de `date + interval` no PostgreSQL.
 */
export function addMonthsISO(iso: string, months: number): string | null {
  const base = parseISODate(iso);
  if (!base || !Number.isInteger(months) || months <= 0) return null;
  const total = base.y * 12 + (base.m - 1) + months;
  const y = Math.floor(total / 12);
  const m = (total % 12) + 1;
  return toISODate(y, m, Math.min(base.d, daysInMonth(y, m)));
}

/** Diferença em dias (to - from). */
export function diffDays(fromISO: string, toISO: string): number | null {
  const a = parseISODate(fromISO);
  const b = parseISODate(toISO);
  if (!a || !b) return null;
  const from = Date.UTC(a.y, a.m - 1, a.d);
  const to = Date.UTC(b.y, b.m - 1, b.d);
  return Math.round((to - from) / DAY_MS);
}

/** Soma dias a uma data ISO. */
export function addDaysISO(iso: string, days: number): string | null {
  const p = parseISODate(iso);
  if (!p) return null;
  const date = new Date(Date.UTC(p.y, p.m - 1, p.d) + days * DAY_MS);
  return toISODate(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

/** 2027-06-28 → "28/06/2027". */
export function formatDatePT(iso: string): string {
  const p = parseISODate(iso);
  if (!p) return iso;
  return `${pad(p.d)}/${pad(p.m)}/${p.y}`;
}
