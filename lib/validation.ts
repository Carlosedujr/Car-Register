import { z } from "zod";

import { formatDatePT, isValidISODate } from "./dates";
import { isNewer } from "./dues";
import { formatKm } from "./format";
import type { Maintenance } from "./types";

/** Validação compartilhada entre o navegador (feedback imediato) e o servidor (regra final). */

export type FieldErrors = Record<string, string>;

export type ParseResult<T> = { ok: true; data: T } | { ok: false; fieldErrors: FieldErrors };

export interface VehicleInput {
  name: string;
  brand: string;
  model: string;
  year: number | null;
  current_km: number | null;
}

export interface MaintenanceInput {
  service: string;
  performed_on: string;
  km: number;
  interval_months: number | null;
  interval_km: number | null;
  cost: number | null;
  notes: string | null;
}

const MAX_KM = 1_000_000_000;

function required(message: string, max: number) {
  return z
    .string()
    .trim()
    .min(1, message)
    .max(max, `Máximo de ${max} caracteres.`);
}

/** Campo numérico inteiro opcional (vazio = não informado). */
function optionalInt(emptyValue: null, invalidMessage: string, min: number, minMessage: string) {
  return z
    .string()
    .trim()
    .refine((v) => v === "" || /^\d+$/.test(v), invalidMessage)
    .transform((v) => (v === "" ? emptyValue : Number(v)))
    .refine((v) => v === emptyValue || (v >= min && v <= MAX_KM), minMessage);
}

const CURRENT_YEAR = new Date().getFullYear();

export const vehicleSchema = z.object({
  name: required("Informe o nome do veículo.", 60),
  brand: required("Informe a marca.", 60),
  model: required("Informe o modelo.", 60),
  year: z
    .string()
    .trim()
    .refine((v) => v === "" || /^\d{4}$/.test(v), "Informe o ano com 4 dígitos (ex.: 2020).")
    .transform((v) => (v === "" ? null : Number(v)))
    .refine((v) => v === null || (v >= 1900 && v <= CURRENT_YEAR + 1), `O ano deve estar entre 1900 e ${CURRENT_YEAR + 1}.`),
  current_km: optionalInt(null, "Informe a quilometragem apenas com números.", 0, "A quilometragem não pode ser negativa."),
});

export function parseVehicle(values: Record<string, string>): ParseResult<VehicleInput> {
  const result = vehicleSchema.safeParse(values);
  if (result.success) return { ok: true, data: result.data };
  return { ok: false, fieldErrors: toFieldErrors(result.error) };
}

export const maintenanceSchema = z
  .object({
    service: required("Informe o serviço realizado (ex.: Troca de óleo).", 80),
    performed_on: z
      .string()
      .refine(isValidISODate, "Informe uma data válida."),
    km: z
      .string()
      .trim()
      .refine((v) => /^\d+$/.test(v), "Informe a quilometragem apenas com números.")
      .transform(Number)
      .refine((v) => v <= MAX_KM, "Quilometragem muito alta. Confira o valor."),
    interval_months: optionalInt(
      null,
      "Informe o intervalo em meses apenas com números.",
      1,
      "O intervalo em meses deve ser maior que zero.",
    ),
    interval_km: optionalInt(
      null,
      "Informe o intervalo em km apenas com números.",
      1,
      "O intervalo em km deve ser maior que zero.",
    ),
    cost: z
      .string()
      .trim()
      .refine((v) => v === "" || /^\d{1,9}([.,]\d{0,2})?$/.test(v), "Informe o custo apenas com números (ex.: 250,00).")
      .transform((v) => (v === "" ? null : Number(v.replace(",", "."))))
      .refine((v) => v === null || v >= 0, "O custo não pode ser negativo."),
    notes: z
      .string()
      .trim()
      .max(2000, "Máximo de 2.000 caracteres.")
      .transform((v) => (v === "" ? null : v)),
  })
  .refine((d) => (d.interval_months ?? 0) > 0 || (d.interval_km ?? 0) > 0, {
    error: "Informe o intervalo em meses ou em quilômetros — pelo menos um deles é necessário para calcular o próximo prazo.",
    path: ["interval_months"],
  });

export interface ParseMaintenanceOptions {
  /** Última data aceita (hoje). O servidor usa UTC por tolerância a fuso horário. */
  maxDate: string;
}

export function parseMaintenance(
  values: Record<string, string>,
  { maxDate }: ParseMaintenanceOptions,
): ParseResult<MaintenanceInput> {
  const notFuture = maintenanceSchema.superRefine((d, ctx) => {
    if (isValidISODate(d.performed_on) && d.performed_on > maxDate) {
      ctx.addIssue({ code: "custom", path: ["performed_on"], message: "A data não pode ser futura." });
    }
  });
  const result = notFuture.safeParse(values);
  if (result.success) return { ok: true, data: result.data };
  return { ok: false, fieldErrors: toFieldErrors(result.error) };
}

export function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !(key in errors)) errors[key] = issue.message;
  }
  return errors;
}

/**
 * Aviso (não bloqueante) quando a quilometragem informada é menor que a do
 * registro mais recente do veículo — normalmente é um erro de digitação.
 */
export function findKmWarning(km: number, records: Maintenance[], excludeId?: string): string | null {
  const others = records.filter((r) => r.id !== excludeId);
  if (others.length === 0) return null;
  const latest = others.reduce((a, b) => (isNewer(b, a) ? b : a));
  if (km >= latest.km) return null;
  return `A quilometragem informada (${formatKm(km)} km) é menor que a do registro mais recente (${formatDatePT(latest.performed_on)}: ${formatKm(latest.km)} km). Confira se está correta.`;
}

/** Converte os campos de um formulário em um objeto simples de texto. */
export function formValues(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    out[key] = typeof value === "string" ? value : "";
  }
  return out;
}
