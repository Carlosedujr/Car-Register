export { formatDatePT } from "./dates";

const numberFormatter = new Intl.NumberFormat("pt-BR");
const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/** 106500 → "106.500" */
export function formatKm(km: number): string {
  return numberFormatter.format(km);
}

/** 250.5 → "R$ 250,50" */
export function formatCurrency(value: number): string {
  return currencyFormatter.format(value);
}

/** 1 dia / 3 dias */
export function plural(count: number, singular: string, pluralForm: string): string {
  return count === 1 ? singular : pluralForm;
}

/** "Honda FIT · 2020" ou só "Honda FIT" quando o ano não foi informado. */
export function describeVehicle(v: { brand: string; model: string; year: number | null }): string {
  const base = `${v.brand} ${v.model}`.trim();
  return v.year ? `${base} · ${v.year}` : base;
}
