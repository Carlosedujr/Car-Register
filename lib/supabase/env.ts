/** Variáveis de ambiente do Supabase (definidas no Vercel ou em .env.local). */

/**
 * Nome fixo do cookie de sessão. Sem ele, o nome é derivado do host do Supabase e
 * pode diferir entre navegador e servidor no modo proxy (localhost × 127.0.0.1).
 */
export const SESSION_COOKIE_OPTIONS = { name: "sb-car-register-auth-token" };

export interface SupabaseEnv {
  url: string;
  anonKey: string;
}

/** Configuração como foi definida (o navegador usa a URL tal qual, embutida no build). */
export function getSupabaseEnv(): SupabaseEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseEnv() !== null;
}

/**
 * Configuração usada no servidor. Permite, opcionalmente, que o Supabase seja
 * acessado pela mesma origem do site (proxy): quando NEXT_PUBLIC_SUPABASE_URL é
 * relativo (ex.: "/supabase"), o servidor fala direto com SUPABASE_PROXY_TARGET
 * (a raiz do Supabase, sem o prefixo).
 */
export function getServerSupabaseEnv(): SupabaseEnv | null {
  const env = getSupabaseEnv();
  if (!env) return null;
  if (/^https?:\/\//i.test(env.url)) return env;

  const target = process.env.SUPABASE_PROXY_TARGET?.replace(/\/$/, "");
  if (!target) {
    throw new Error(
      `NEXT_PUBLIC_SUPABASE_URL relativo ("${env.url}") exige SUPABASE_PROXY_TARGET no servidor.`,
    );
  }
  return { ...env, url: target };
}
