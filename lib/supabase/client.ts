import { createBrowserClient } from "@supabase/ssr";

import { SESSION_COOKIE_OPTIONS } from "./env";

/** Cliente Supabase para uso em Componentes de Cliente (navegador). */
export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  // URL relativa = acesso pela mesma origem do site (ver lib/supabase/env.ts).
  const absolute = /^https?:\/\//i.test(url) ? url : `${window.location.origin}${url}`;
  return createBrowserClient(absolute, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookieOptions: SESSION_COOKIE_OPTIONS,
  });
}
