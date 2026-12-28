"use client";

import Link from "next/link";
import { useMemo, useState, useTransition, type FormEvent } from "react";

import { type MaintenanceFormState, type MaintenanceTarget } from "@/app/actions/maintenances";
import { Button, buttonClass, cn } from "@/components/Button";
import { DueFacts } from "@/components/DueFacts";
import { Icon } from "@/components/Icon";
import { FormError, Notice } from "@/components/Notice";
import { FormActions, FormField, inputClass } from "@/components/form";
import { computeDue } from "@/lib/dues";
import { formatDatePT, isValidISODate } from "@/lib/dates";
import { formatKm, plural } from "@/lib/format";
import { findKmWarning, formValues, parseMaintenance } from "@/lib/validation";
import type { Maintenance, Vehicle } from "@/lib/types";

interface InitialValues {
  service: string;
  performed_on: string;
  km: string;
  interval_months: string;
  interval_km: string;
  cost: string;
  notes: string;
}

function initialValues(vehicle: Vehicle, record?: Maintenance, from?: Maintenance): InitialValues {
  if (record) {
    return {
      service: record.service,
      performed_on: record.performed_on,
      km: String(record.km),
      interval_months: record.interval_months?.toString() ?? "",
      interval_km: record.interval_km?.toString() ?? "",
      cost: record.cost === null ? "" : record.cost.toFixed(2).replace(".", ","),
      notes: record.notes ?? "",
    };
  }
  const base = from ?? null;
  return {
    service: base?.service ?? "",
    performed_on: "",
    km: vehicle.current_km?.toString() ?? "",
    interval_months: base?.interval_months?.toString() ?? "",
    interval_km: base?.interval_km?.toString() ?? "",
    cost: "",
    notes: "",
  };
}

/**
 * Formulário de manutenção (nova ou edição). Mostra a prévia do próximo prazo
 * enquanto o usuário preenche e avisa quando a quilometragem parece inconsistente.
 */
export function MaintenanceForm({
  vehicle,
  records,
  record,
  from,
  action,
  cancelHref,
  today,
}: {
  vehicle: Vehicle;
  /** Outros registros do veículo (para o aviso de quilometragem). */
  records: Maintenance[];
  record?: Maintenance;
  /** Registro usado como base de uma nova manutenção. */
  from?: Maintenance;
  action: (target: MaintenanceTarget, formData: FormData) => Promise<MaintenanceFormState>;
  cancelHref: string;
  /** Data de hoje no fuso do visitante (calculada no servidor). */
  today: string;
}) {
  const initial = useMemo(() => initialValues(vehicle, record, from), [vehicle, record, from]);
  const [service, setService] = useState(initial.service);
  const [performedOn, setPerformedOn] = useState(initial.performed_on || today);
  const [km, setKm] = useState(initial.km);
  const [months, setMonths] = useState(initial.interval_months);
  const [kmInterval, setKmInterval] = useState(initial.interval_km);
  const [state, setState] = useState<MaintenanceFormState>({});
  const [pending, startTransition] = useTransition();

  const kmValid = /^\d+$/.test(km.trim());
  const preview = useMemo(() => {
    if (!kmValid || !isValidISODate(performedOn)) return null;
    const intervalMonths = months.trim() ? Number(months) : null;
    const intervalKm = kmInterval.trim() ? Number(kmInterval) : null;
    if (!intervalMonths && !intervalKm) return null;
    if ((intervalMonths !== null && intervalMonths <= 0) || (intervalKm !== null && intervalKm <= 0)) return null;
    return computeDue(
      { service: service.trim() || "Serviço", performed_on: performedOn, km: Number(km), interval_months: intervalMonths, interval_km: intervalKm },
      today,
      vehicle.current_km,
    );
  }, [km, kmValid, performedOn, months, kmInterval, service, today, vehicle.current_km]);

  const kmWarning = useMemo(() => (kmValid ? findKmWarning(Number(km), records, record?.id) : null), [km, kmValid, records, record?.id]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const clientCheck = parseMaintenance(formValues(formData), { maxDate: today });
    if (!clientCheck.ok) {
      setState({ fieldErrors: clientCheck.fieldErrors });
      return;
    }
    startTransition(async () => {
      setState(await action({ vehicleId: vehicle.id, recordId: record?.id ?? null }, formData));
    });
  }

  const errors = state.fieldErrors ?? {};

  return (
    <form onSubmit={onSubmit} noValidate aria-busy={pending} className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-5">
        {from ? (
          <Notice
            notice={{
              kind: "ok",
              text: `Intervalo copiado do registro de ${from.performed_on}. Ajuste o que precisar.`,
            }}
          />
        ) : null}

        <FormField label="Serviço realizado" htmlFor="service" error={errors.service} hint="Texto livre: Troca de óleo, Revisão, Pneus, Alinhamento…">
          <input
            id="service"
            name="service"
            required
            maxLength={80}
            list="service-suggestions"
            value={service}
            onChange={(event) => setService(event.target.value)}
            placeholder="Troca de óleo"
            aria-invalid={Boolean(errors.service)}
            className={inputClass}
          />
          <datalist id="service-suggestions">
            {["Troca de óleo", "Revisão", "Pneus", "Alinhamento", "Balanceamento", "Filtros", "Freios", "Correia dentada", "Bateria", "Ar-condicionado"].map(
              (suggestion) => (
                <option key={suggestion} value={suggestion} />
              ),
            )}
          </datalist>
        </FormField>

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="Data da manutenção" htmlFor="performed_on" error={errors.performed_on}>
            <input
              id="performed_on"
              name="performed_on"
              type="date"
              required
              max={today}
              value={performedOn}
              onChange={(event) => setPerformedOn(event.target.value)}
              aria-invalid={Boolean(errors.performed_on)}
              className={inputClass}
            />
          </FormField>
          <FormField label="Quilometragem" htmlFor="km" error={errors.km} hint="Leitura do odômetro no momento do serviço.">
            <input
              id="km"
              name="km"
              inputMode="numeric"
              required
              value={km}
              onChange={(event) => setKm(event.target.value.replace(/\D/g, ""))}
              placeholder="95000"
              aria-invalid={Boolean(errors.km)}
              aria-describedby={kmWarning ? "km-warning" : undefined}
              className={cn(inputClass, "tabular-nums")}
            />
          </FormField>
        </div>

        {kmWarning ? (
          <p id="km-warning" role="alert" className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
            {kmWarning}
          </p>
        ) : null}

        <fieldset className="rounded-xl border border-zinc-200 p-4 sm:p-5">
          <legend className="px-1 text-sm font-semibold text-zinc-800">Intervalo para a próxima</legend>
          <p className="mb-4 text-sm text-zinc-500">Informe em meses, em quilômetros ou nos dois. Pelo menos um é necessário.</p>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Meses" htmlFor="interval_months" error={errors.interval_months}>
              <input
                id="interval_months"
                name="interval_months"
                inputMode="numeric"
                value={months}
                onChange={(event) => setMonths(event.target.value.replace(/\D/g, ""))}
                placeholder="12"
                aria-invalid={Boolean(errors.interval_months)}
                className={cn(inputClass, "tabular-nums")}
              />
            </FormField>
            <FormField label="Quilômetros" htmlFor="interval_km" error={errors.interval_km}>
              <input
                id="interval_km"
                name="interval_km"
                inputMode="numeric"
                value={kmInterval}
                onChange={(event) => setKmInterval(event.target.value.replace(/\D/g, ""))}
                placeholder="10000"
                aria-invalid={Boolean(errors.interval_km)}
                className={cn(inputClass, "tabular-nums")}
              />
            </FormField>
          </div>
        </fieldset>

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="Custo (opcional)" htmlFor="cost" error={errors.cost}>
            <input
              id="cost"
              name="cost"
              inputMode="decimal"
              defaultValue={initial.cost}
              placeholder="250,00"
              aria-invalid={Boolean(errors.cost)}
              className={inputClass}
            />
          </FormField>
          <FormField label="Observações (opcional)" htmlFor="notes" error={errors.notes} className="sm:col-span-2">
            <textarea
              id="notes"
              name="notes"
              rows={4}
              maxLength={2000}
              defaultValue={initial.notes}
              placeholder="Peças trocadas, oficina, notas…"
              aria-invalid={Boolean(errors.notes)}
              className={cn(inputClass, "resize-y")}
            />
          </FormField>
        </div>

        <FormError message={state.error} />

        <FormActions>
          <Link href={cancelHref} className={buttonClass("secondary")}>
            Cancelar
          </Link>
          <Button type="submit" kind="primary" disabled={pending}>
            {pending ? "Salvando…" : record ? "Salvar alterações" : "Salvar manutenção"}
          </Button>
        </FormActions>
      </div>

      <aside className="h-fit rounded-xl border border-zinc-200 bg-white p-5 lg:sticky lg:top-6">
        <h2 className="text-sm font-semibold text-zinc-800">Prévia do próximo prazo</h2>
        {preview ? (
          <div className="mt-3 space-y-3">
            <p className="text-2xl font-semibold tabular-nums text-zinc-900">
              {preview.dueDate ? formatDatePT(preview.dueDate) : "—"}
            </p>
            <DueFacts due={preview} mode="live" />
            <p className="text-xs text-zinc-500">
              {months.trim() ? `${Number(months)} ${plural(Number(months), "mês", "meses")} após a manutenção` : ""}
              {months.trim() && kmInterval.trim() ? " · " : ""}
              {kmInterval.trim() ? `+${formatKm(Number(kmInterval))} km` : ""}
            </p>
          </div>
        ) : (
          <p className="mt-3 text-sm text-zinc-500">
            Preencha data, quilometragem e pelo menos um intervalo para ver a data e a quilometragem previstas.
          </p>
        )}
        {from ? (
          <div className="mt-4 border-t border-zinc-200 pt-4">
            <p className="text-xs font-medium text-zinc-500">Prazo do registro anterior</p>
            <div className="mt-2 text-sm text-zinc-700">
              <DueFacts due={computeDue(from, today, vehicle.current_km)} mode="static" />
            </div>
          </div>
        ) : null}
      </aside>
    </form>
  );
}
