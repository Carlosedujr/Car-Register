import { createClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";

import { requireUser } from "./session";
import { getServerSupabaseEnv } from "./supabase/env";

/** Administrador = a conta cujo e-mail está em ADMIN_EMAIL (variável só do servidor). */
export function isAdmin(email: string | undefined): boolean {
  const admin = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return Boolean(admin) && email?.toLowerCase() === admin;
}

/** Chame no início de toda página e ação administrativa. */
export async function requireAdmin() {
  const user = await requireUser();
  if (!isAdmin(user.email)) notFound();
  return user;
}

/** Cliente com a chave secreta: ignora o RLS. Use só no servidor, depois de requireAdmin(). */
export function createAdminClient() {
  const env = getServerSupabaseEnv();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!env || !key) return null;
  return createClient(env.url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
