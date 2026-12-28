import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/LoginForm";
import { Notice } from "@/components/Notice";
import { Logo } from "@/components/Logo";
import { SetupNotice } from "@/components/SetupNotice";
import { noticeFrom } from "@/lib/flash";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Entrar",
};

/** Entrada por e-mail + código de verificação. Usuário já autenticado vai direto ao Painel. */
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (!isSupabaseConfigured()) {
    return (
      <main className="flex flex-1 items-center px-4 py-12">
        <div className="w-full">
          <div className="mx-auto mb-6 flex max-w-2xl items-center justify-center gap-3">
            <Logo className="h-10 w-10 rounded-xl" />
            <span className="text-xl font-semibold text-zinc-900">Car Register</span>
          </div>
          <SetupNotice />
        </div>
      </main>
    );
  }

  if (await getUser()) redirect("/");

  const notice = noticeFrom(await searchParams);

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12 sm:py-16">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Logo className="mx-auto h-12 w-12 rounded-xl" />
          <div className="mt-3 text-lg font-semibold text-zinc-900">Car Register</div>
          <h1 className="mt-6 text-2xl font-bold tracking-tight text-zinc-900">
            Registre as manutenções do seu carro e saiba quando é a próxima
          </h1>
          <p className="mt-2 text-zinc-500">Entre com seu e-mail para acompanhar prazos por tempo e por quilometragem.</p>
        </div>
        <Notice notice={notice} />
        <LoginForm />
        <p className="mt-6 text-center text-xs text-zinc-500">
          Seus veículos e registros ficam salvos na sua conta e são visíveis apenas para você.
        </p>
      </div>
    </main>
  );
}
