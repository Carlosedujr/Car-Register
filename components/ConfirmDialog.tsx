"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";

import { Icon } from "@/components/Icon";
import { Button, cn } from "@/components/Button";
import { FormError } from "@/components/Notice";

export interface ConfirmResult {
  error?: string;
}

/** Diálogo de confirmação explícito (exclusões). */
export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  onConfirm,
  trigger,
  triggerClassName,
}: {
  title: string;
  message: ReactNode;
  confirmLabel: string;
  /** Ação de servidor (já com os argumentos amarrados via .bind) — funções comuns não podem vir de um Componente de Servidor. */
  onConfirm: () => Promise<ConfirmResult | void>;
  trigger: ReactNode;
  triggerClassName?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function open() {
    setError(null);
    dialogRef.current?.showModal();
  }

  function confirm() {
    startTransition(async () => {
      const result = await onConfirm();
      if (result?.error) {
        setError(result.error);
        return;
      }
      dialogRef.current?.close();
    });
  }

  return (
    <>
      <Button kind="ghost" size="sm" className={cn("text-red-600 hover:bg-red-50 hover:text-red-700", triggerClassName)} onClick={open}>
        {trigger}
      </Button>
      <dialog
        ref={dialogRef}
        aria-labelledby="confirm-title"
        onCancel={() => setError(null)}
        className="w-[calc(100%-2rem)] max-w-md"
      >
        <div className="p-6">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
              <Icon name="alert" className="h-5 w-5" />
            </span>
            <div>
              <h2 id="confirm-title" className="text-lg font-semibold text-zinc-900">
                {title}
              </h2>
              <div className="mt-2 text-sm text-zinc-600">{message}</div>
            </div>
          </div>
          <FormError message={error ?? undefined} className="mt-4 mb-0" />
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button onClick={() => dialogRef.current?.close()} disabled={pending}>
              Cancelar
            </Button>
            <Button kind="danger" onClick={confirm} disabled={pending}>
              {pending ? "Excluindo…" : confirmLabel}
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
