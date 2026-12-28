import { addMonthsISO, diffDays } from "./dates";
import { formatKm, plural } from "./format";
import type { Maintenance } from "./types";

/** Faixas de "Próxima": até 30 dias ou até 1.000 km. */
export const UPCOMING_DAYS = 30;
export const UPCOMING_KM = 1000;

export type Status = "late" | "upcoming" | "ok";

export const STATUS_LABEL: Record<Status, string> = {
  late: "Atrasada",
  upcoming: "Próxima",
  ok: "Em dia",
};

/**
 * Entrada mínima para calcular um prazo: serve tanto para um registro salvo
 * quanto para um rascunho do formulário (pré-visualização).
 */
export interface DueInput {
  service: string;
  performed_on: string;
  km: number;
  interval_months: number | null;
  interval_km: number | null;
}

export interface Due {
  service: string;
  /** Data e quilometragem do último registro do serviço. */
  lastDate: string;
  lastKm: number;
  /** Data prevista (data da manutenção + intervalo em meses), se houver. */
  dueDate: string | null;
  /** Quilometragem prevista (km da manutenção + intervalo em km), se houver. */
  dueKm: number | null;
  /** Dias até (ou desde) a data prevista. Negativo = atrasada. */
  daysLeft: number | null;
  /** Km até (ou além da) a quilometragem prevista. Exige a quilometragem atual do veículo. */
  kmLeft: number | null;
  /** Fração do intervalo já consumida (0 a 1 = dentro do prazo; ≥ 1 = atrasada). */
  progress: number;
  status: Status;
}

export interface ServiceDue extends Due {
  /** Registro mais recente do serviço (é dele que sai o prazo vigente). */
  recordId: string;
}

/** Chave que agrupa registros do mesmo serviço: "Troca de óleo" ≡ "troca de oleo ". */
export function normalizeService(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

/** `a` é mais recente que `b`? (data, depois quilometragem, depois criação) */
export function isNewer(a: Maintenance, b: Maintenance): boolean {
  if (a.performed_on !== b.performed_on) return a.performed_on > b.performed_on;
  if (a.km !== b.km) return a.km > b.km;
  return a.created_at > b.created_at;
}

/**
 * Calcula o próximo prazo de um registro.
 * - quando só uma dimensão foi informada, somente ela é avaliada;
 * - com as duas, vale a mais próxima de vencer (status pior).
 */
export function computeDue(input: DueInput, today: string, currentKm: number | null): Due {
  const dueDate = input.interval_months ? addMonthsISO(input.performed_on, input.interval_months) : null;
  const dueKm = input.interval_km ? input.km + input.interval_km : null;

  const daysLeft = dueDate ? diffDays(today, dueDate) : null;
  const kmLeft = dueKm !== null && currentKm !== null ? dueKm - currentKm : null;

  let progress = 0;
  if (dueDate) {
    const total = diffDays(input.performed_on, dueDate) ?? 0;
    const elapsed = diffDays(input.performed_on, today) ?? 0;
    if (total > 0) progress = Math.max(progress, Math.max(0, elapsed / total));
  }
  if (dueKm !== null && currentKm !== null) {
    const total = dueKm - input.km;
    if (total > 0) progress = Math.max(progress, Math.max(0, (currentKm - input.km) / total));
  }

  const late = (daysLeft !== null && daysLeft < 0) || (kmLeft !== null && kmLeft <= 0);
  const upcoming =
    (daysLeft !== null && daysLeft <= UPCOMING_DAYS) || (kmLeft !== null && kmLeft <= UPCOMING_KM);

  return {
    service: input.service,
    lastDate: input.performed_on,
    lastKm: input.km,
    dueDate,
    dueKm,
    daysLeft,
    kmLeft,
    progress,
    status: late ? "late" : upcoming ? "upcoming" : "ok",
  };
}

/**
 * Próximas manutenções de um veículo: para cada serviço vale apenas o registro
 * mais recente. A saída vem ordenada por urgência (mais urgente primeiro).
 */
export function computeUpcoming(records: Maintenance[], today: string, currentKm: number | null): ServiceDue[] {
  const latestByService = new Map<string, Maintenance>();
  for (const record of records) {
    const key = normalizeService(record.service);
    const current = latestByService.get(key);
    if (!current || isNewer(record, current)) latestByService.set(key, record);
  }

  const list: ServiceDue[] = [];
  for (const record of latestByService.values()) {
    list.push({ recordId: record.id, ...computeDue(record, today, currentKm) });
  }
  return sortByUrgency(list);
}

const STATUS_ORDER: Record<Status, number> = { late: 0, upcoming: 1, ok: 2 };

/** Ordena por status (Atrasada → Próxima → Em dia) e, dentro dele, pelo mais avançado. */
export function sortByUrgency<T extends Due>(items: T[]): T[] {
  return [...items].sort(
    (a, b) =>
      STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
      b.progress - a.progress ||
      a.service.localeCompare(b.service, "pt-BR"),
  );
}

/** Histórico em ordem cronológica (mais recente primeiro). */
export function sortHistory(records: Maintenance[]): Maintenance[] {
  return [...records].sort((a, b) => (isNewer(a, b) ? -1 : isNewer(b, a) ? 1 : 0));
}

/** "faltam 182 dias" / "vence hoje" / "atrasada 5 dias" */
export function describeDays(daysLeft: number): string {
  if (daysLeft < 0) return `atrasada ${plural(-daysLeft, "1 dia", `${-daysLeft} dias`)}`;
  if (daysLeft === 0) return "vence hoje";
  return `faltam ${plural(daysLeft, "1 dia", `${daysLeft} dias`)}`;
}

/** "faltam 5.000 km" / "quilometragem prevista atingida" / "ultrapassou 300 km" */
export function describeKm(kmLeft: number): string {
  if (kmLeft < 0) return `ultrapassou ${plural(-kmLeft, "1 km", `${formatKm(-kmLeft)} km`)}`;
  if (kmLeft === 0) return "quilometragem prevista atingida";
  return `faltam ${plural(kmLeft, "1 km", `${formatKm(kmLeft)} km`)}`;
}

/** Resumo do veículo: só atrasadas e próximas contam como pendentes. */
export function describePending(items: Pick<Due, "status">[]): string {
  if (items.length === 0) return "Nenhum prazo definido";
  const late = items.filter((item) => item.status === "late").length;
  const pending = late + items.filter((item) => item.status === "upcoming").length;
  if (pending === 0) return "Tudo em dia";
  const total = `${pending} ${plural(pending, "manutenção pendente", "manutenções pendentes")}`;
  return late > 0 ? `${total} (${late} ${plural(late, "atrasada", "atrasadas")})` : total;
}
