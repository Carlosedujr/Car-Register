"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { buttonClass, cn } from "@/components/Button";
import { FormError } from "@/components/Notice";
import { FormField, inputClass } from "@/components/form";
import { authErrorMessage } from "@/lib/auth-errors";
import { createClient } from "@/lib/supabase/client";

/** Entrada com e-mail e senha. Não há cadastro: o acesso é criado pelo administrador. */
export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const { error } = await createClient().auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error) {
      setPending(false);
      setError(authErrorMessage(error));
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
      <form onSubmit={onSubmit} aria-busy={pending} className="space-y-5">
        <FormField label="E-mail" htmlFor="email">
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            placeholder="voce@exemplo.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={inputClass}
          />
        </FormField>
        <FormField label="Senha" htmlFor="password">
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={inputClass}
          />
        </FormField>
        <FormError message={error ?? undefined} />
        <button type="submit" className={cn(buttonClass("primary"), "w-full")} disabled={pending}>
          {pending ? "Entrando…" : "Entrar"}
        </button>
        <p className="text-center text-sm text-zinc-500">Não tem acesso ou esqueceu a senha? Fale com o administrador.</p>
      </form>
    </div>
  );
}
