import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { getServerSupabaseEnv, SESSION_COOKIE_OPTIONS } from "./env";

/** Cliente Supabase para uso no servidor (Componentes de Servidor, Server Actions e Route Handlers). */
export async function createClient() {
  // Lê os cookies primeiro: isso marca a rota como dinâmica (renderizada por requisição).
  const cookieStore = await cookies();

  const env = getServerSupabaseEnv();
  if (!env) {
    throw new Error(
      "Supabase não configurado: defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY (veja o README).",
    );
  }

  return createServerClient(env.url, env.anonKey, {
    cookieOptions: SESSION_COOKIE_OPTIONS,
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Chamado de um Componente de Servidor (não pode gravar cookies).
          // Pode ser ignorado: o proxy (proxy.ts) já renova a sessão e grava os cookies.
        }
      },
    },
  });
}
