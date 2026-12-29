"use client";

import { useActionState, type ReactNode } from "react";

import type { UserFormState } from "@/app/actions/users";
import { Button } from "@/components/Button";
import { FormError } from "@/components/Notice";

/** Formulário simples ligado a uma Server Action, com mensagem de erro ou sucesso. */
export function ActionForm({
  action,
  submitLabel,
  children,
}: {
  action: (state: UserFormState, data: FormData) => Promise<UserFormState>;
  submitLabel: string;
  children: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="flex flex-col gap-4">
      {children}
      <FormError message={state.error} className="" />
      {state.ok ? <p role="status" className="text-sm text-emerald-700">{state.ok}</p> : null}
      <Button type="submit" kind="primary" disabled={pending} className="self-start">
        {pending ? "Salvando…" : submitLabel}
      </Button>
    </form>
  );
}
