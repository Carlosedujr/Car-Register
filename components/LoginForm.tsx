"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { Icon } from "@/components/Icon";
import { buttonClass, cn } from "@/components/Button";
import { FormError } from "@/components/Notice";
import { FormField, inputClass } from "@/components/form";
import { authErrorMessage } from "@/lib/auth-errors";
import { createClient } from "@/lib/supabase/client";

const RESEND_COOLDOWN_SECONDS = 30;
const CODE_LENGTH = 6;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Step = "email" | "code";

/** Entrada por e-mail: recebe um código de 6 dígitos e o confirma para criar a sessão. */
export function LoginForm() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const normalizedEmail = email.trim().toLowerCase();

  async function sendCode(target: string) {
    setSending(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: target,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setSending(false);
    if (error) {
      setError(authErrorMessage(error));
      return;
    }
    setStep("code");
    setCode("");
    setCooldown(RESEND_COOLDOWN_SECONDS);
  }

  function onEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!EMAIL_RE.test(normalizedEmail)) {
      setError("Informe um e-mail válido.");
      return;
    }
    void sendCode(normalizedEmail);
  }

  function onCodeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = code.trim();
    if (token.length !== CODE_LENGTH) {
      setError(`Digite os ${CODE_LENGTH} dígitos do código.`);
      return;
    }
    setVerifying(true);
    setError(null);
    const supabase = createClient();
    void supabase.auth.verifyOtp({ email: normalizedEmail, token, type: "email" }).then(({ error }) => {
      setVerifying(false);
      if (error) {
        setError(authErrorMessage(error));
        setCode("");
        return;
      }
      router.replace("/");
      router.refresh();
    });
  }

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
      {step === "email" ? (
        <form onSubmit={onEmailSubmit} aria-busy={sending} className="space-y-5">
          <FormField label="E-mail" htmlFor="email" error={undefined}>
            <input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              placeholder="voce@exemplo.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={inputClass}
            />
          </FormField>
          <FormError message={error ?? undefined} />
          <button type="submit" className={cn(buttonClass("primary"), "w-full")} disabled={sending}>
            {sending ? <Icon name="clock" className="h-4 w-4 animate-pulse" /> : <Icon name="mail" className="h-4 w-4" />}
            {sending ? "Enviando código…" : "Receber código"}
          </button>
          <p className="text-center text-sm text-zinc-500">
            Você receberá um código de 6 dígitos por e-mail. Não precisa de senha.
          </p>
        </form>
      ) : (
        <form onSubmit={onCodeSubmit} aria-busy={verifying} className="space-y-5">
          <div>
            <p className="text-sm text-zinc-600">
              Enviamos um código de 6 dígitos para <strong className="text-zinc-900">{normalizedEmail}</strong>.
            </p>
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setError(null);
              }}
              className="mt-1 text-sm text-blue-600 underline-offset-2 hover:underline"
            >
              Corrigir e-mail
            </button>
          </div>
          <FormField label="Código de verificação" htmlFor="code" error={undefined}>
            <input
              id="code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={CODE_LENGTH}
              required
              autoFocus
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
              className={cn(inputClass, "text-center text-2xl font-semibold tracking-[0.5em]")}
              placeholder="000000"
            />
          </FormField>
          <FormError message={error ?? undefined} />
          <button type="submit" className={cn(buttonClass("primary"), "w-full")} disabled={verifying || code.length !== CODE_LENGTH}>
            {verifying ? "Entrando…" : "Entrar"}
          </button>
          <div className="flex flex-col items-center gap-1 text-sm">
            <button
              type="button"
              onClick={() => void sendCode(normalizedEmail)}
              disabled={sending || cooldown > 0}
              className="text-blue-600 underline-offset-2 hover:underline disabled:text-zinc-400 disabled:no-underline"
            >
              {cooldown > 0 ? `Reenviar código em ${cooldown}s` : "Reenviar código"}
            </button>
            <span className="text-xs text-zinc-500">O código vale por 1 hora.</span>
          </div>
        </form>
      )}
    </div>
  );
}
