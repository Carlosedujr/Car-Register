"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";

import { saveVehicle, type VehicleFormState } from "@/app/actions/vehicles";
import { Button, buttonClass } from "@/components/Button";
import { FormError } from "@/components/Notice";
import { FormActions, FormField, inputClass } from "@/components/form";
import { formValues, parseVehicle } from "@/lib/validation";
import type { Vehicle } from "@/lib/types";

/** Cadastro e edição de veículo (validação no navegador + no servidor). */
export function VehicleForm({ vehicle, cancelHref }: { vehicle?: Vehicle; cancelHref: string }) {
  const [state, setState] = useState<VehicleFormState>({});
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const clientCheck = parseVehicle(formValues(formData));
    if (!clientCheck.ok) {
      setState({ fieldErrors: clientCheck.fieldErrors });
      return;
    }
    startTransition(async () => {
      setState(await saveVehicle(vehicle?.id ?? null, formData));
    });
  }

  const errors = state.fieldErrors ?? {};

  return (
    <form onSubmit={onSubmit} noValidate aria-busy={pending} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label="Apelido / nome" htmlFor="name" error={errors.name} hint="Como você chama esse carro (ex.: Meu Civic).">
          <input
            id="name"
            name="name"
            required
            maxLength={60}
            defaultValue={vehicle?.name ?? ""}
            placeholder="Meu Civic"
            aria-invalid={Boolean(errors.name)}
            className={inputClass}
          />
        </FormField>
        <FormField label="Ano (opcional)" htmlFor="year" error={errors.year}>
          <input
            id="year"
            name="year"
            inputMode="numeric"
            maxLength={4}
            defaultValue={vehicle?.year ?? ""}
            placeholder="2020"
            aria-invalid={Boolean(errors.year)}
            className={inputClass}
          />
        </FormField>
        <FormField label="Marca" htmlFor="brand" error={errors.brand}>
          <input
            id="brand"
            name="brand"
            required
            maxLength={60}
            defaultValue={vehicle?.brand ?? ""}
            placeholder="Honda"
            aria-invalid={Boolean(errors.brand)}
            className={inputClass}
          />
        </FormField>
        <FormField label="Modelo" htmlFor="model" error={errors.model}>
          <input
            id="model"
            name="model"
            required
            maxLength={60}
            defaultValue={vehicle?.model ?? ""}
            placeholder="Civic"
            aria-invalid={Boolean(errors.model)}
            className={inputClass}
          />
        </FormField>
        <FormField
          label="Quilometragem atual (opcional)"
          htmlFor="current_km"
          error={errors.current_km}
          hint="Apenas números. Ela também é atualizada automaticamente ao registrar manutenções."
          className="sm:col-span-2"
        >
          <input
            id="current_km"
            name="current_km"
            inputMode="numeric"
            defaultValue={vehicle?.current_km ?? ""}
            placeholder="95000"
            aria-invalid={Boolean(errors.current_km)}
            className={inputClass}
          />
        </FormField>
      </div>

      <FormError message={state.error} />

      <FormActions>
        <Link href={cancelHref} className={buttonClass("secondary")}>
          Cancelar
        </Link>
        <Button type="submit" kind="primary" disabled={pending}>
          {pending ? "Salvando…" : vehicle ? "Salvar alterações" : "Adicionar veículo"}
        </Button>
      </FormActions>
    </form>
  );
}
