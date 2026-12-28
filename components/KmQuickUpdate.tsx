"use client";

import { useState, useTransition, type FormEvent } from "react";

import { Icon } from "@/components/Icon";
import { updateVehicleKm, type VehicleFormState } from "@/app/actions/vehicles";
import { Button, cn } from "@/components/Button";
import { inputClass } from "@/components/form";
import { formatKm } from "@/lib/format";
import type { Vehicle } from "@/lib/types";

/** Edição rápida da quilometragem atual, no cabeçalho do veículo. */
export function KmQuickUpdate({ vehicle }: { vehicle: Vehicle }) {
  const [editing, setEditing] = useState(false);
  const [state, setState] = useState<VehicleFormState>({});
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await updateVehicleKm(vehicle.id, formData);
      setState(result);
      if (result.ok) {
        setEditing(false);
      }
    });
  }

  const kmError = state.fieldErrors?.current_km;

  return (
    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-zinc-600">
      <span className="inline-flex items-center gap-1.5 tabular-nums">
        <Icon name="gauge" className="h-4 w-4 text-zinc-400" />
        {vehicle.current_km === null ? "Quilometragem atual não informada" : `${formatKm(vehicle.current_km)} km`}
      </span>

      {editing ? (
        <form onSubmit={onSubmit} className="flex flex-wrap items-center gap-2">
          <label htmlFor="current_km" className="sr-only">
            Quilometragem atual
          </label>
          <input
            id="current_km"
            name="current_km"
            inputMode="numeric"
            pattern="[0-9]*"
            required
            autoFocus
            placeholder="Ex.: 95000"
            defaultValue={vehicle.current_km ?? ""}
            aria-invalid={Boolean(kmError)}
            aria-describedby={kmError ? "current_km-error" : undefined}
            className={cn(inputClass, "w-40 py-1.5 text-sm")}
          />
          <Button type="submit" size="sm" kind="primary" disabled={pending}>
            {pending ? "Salvando…" : "Salvar"}
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setEditing(false);
              setState({});
            }}
            disabled={pending}
          >
            Cancelar
          </Button>
          {kmError ? (
            <p id="current_km-error" role="alert" className="w-full text-sm text-red-600">
              {kmError}
            </p>
          ) : null}
          {state.error ? (
            <p role="alert" className="w-full text-sm text-red-600">
              {state.error}
            </p>
          ) : null}
        </form>
      ) : (
        <button
          type="button"
          onClick={() => {
            setState({});
            setEditing(true);
          }}
          className="text-sm font-medium text-blue-600 underline-offset-2 hover:underline"
        >
          {vehicle.current_km === null ? "Informar quilometragem" : "Atualizar"}
        </button>
      )}
      {state.ok && !editing ? (
        <span role="status" className="text-sm text-emerald-700">
          Quilometragem atualizada.
        </span>
      ) : null}
    </div>
  );
}
