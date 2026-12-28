import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";

import { todayISO } from "./dates";
import { createClient } from "./supabase/server";

/**
 * Usuário autenticado, validado no servidor Supabase (uma vez por requisição,
 * mesmo sendo chamado em vários componentes) — ou null se não houver sessão.
 */
export const getUser = cache(async (): Promise<User | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
});

/** Redireciona para o login quando não há usuário autenticado. */
export async function requireUser(): Promise<User> {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

/**
 * Data de hoje no fuso do visitante. Na Vercel o fuso chega no cabeçalho
 * `x-vercel-ip-timezone`; fora dela usa APP_TIMEZONE (ou UTC) como padrão.
 */
export async function getToday(): Promise<string> {
  const requestHeaders = await headers();
  const timeZone = requestHeaders.get("x-vercel-ip-timezone") || process.env.APP_TIMEZONE || "UTC";
  return todayISO(timeZone);
}
