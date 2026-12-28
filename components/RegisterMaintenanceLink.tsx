"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import { Icon } from "@/components/Icon";
import { Button, buttonClass, type ButtonKind } from "@/components/Button";

/**
 * Atalho "Registrar manutenção": com um único veículo vai direto ao formulário;
 * com vários, deixa o usuário escolher em qual veículo vai registrar.
 */
export function RegisterMaintenanceLink({
  vehicles,
  kind = "primary",
  label = "Registrar manutenção",
  size = "md",
  className,
}: {
  vehicles: { id: string; name: string }[];
  kind?: ButtonKind;
  label?: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  if (vehicles.length <= 1) {
    const href = vehicles.length === 1 ? `/veiculos/${vehicles[0].id}/manutencao/nova` : "/veiculos/nova";
    return (
      <Link href={href} className={buttonClass(kind, size) + " " + (className ?? "")}>
        <Icon name="plus" className="h-4 w-4" />
        {vehicles.length === 1 ? label : "Adicionar veículo"}
      </Link>
    );
  }

  return (
    <>
      <Button
        kind={kind}
        size={size}
        className={className}
        onClick={() => {
          setOpen(true);
          dialogRef.current?.showModal();
        }}
      >
        <Icon name="plus" className="h-4 w-4" />
        {label}
      </Button>
      <dialog
        ref={dialogRef}
        aria-labelledby="choose-vehicle-title"
        onClose={() => setOpen(false)}
        className={open ? "block" : ""}
      >
        <div className="p-6">
          <h2 id="choose-vehicle-title" className="text-lg font-semibold text-zinc-900">
            Em qual veículo?
          </h2>
          <ul className="mt-4 flex flex-col gap-2">
            {vehicles.map((vehicle) => (
              <li key={vehicle.id}>
                <Link
                  href={`/veiculos/${vehicle.id}/manutencao/nova`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 px-4 py-3 text-sm font-medium text-zinc-900 transition-colors hover:bg-zinc-50"
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon name="car" className="h-4 w-4 text-zinc-500" />
                    {vehicle.name}
                  </span>
                  <Icon name="chevronRight" className="h-4 w-4 text-zinc-400" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex justify-end">
            <Button onClick={() => dialogRef.current?.close()}>Cancelar</Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
