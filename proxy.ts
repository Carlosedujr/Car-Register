import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { getServerSupabaseEnv, SESSION_COOKIE_OPTIONS } from "@/lib/supabase/env";

const PUBLIC_PATHS = ["/login", "/auth/"];

/**
 * Proteção de rotas + renovação da sessão Supabase.
 * A validação completa do usuário acontece no servidor (lib/session.ts) e o
 * RLS do banco protege os dados; aqui fazemos a checagem rápida por cookie.
 */
export async function proxy(request: NextRequest) {
  const env = getServerSupabaseEnv();
  // Sem configuração, deixamos a requisição passar: as páginas mostram um aviso de configuração.
  if (!env) return NextResponse.next({ request });

  let response = NextResponse.next({ request });

  const supabase = createServerClient(env.url, env.anonKey, {
    cookieOptions: SESSION_COOKIE_OPTIONS,
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        // Cookies precisam ser definidos no request para que as chamadas seguintes os enxerguem…
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        // …e na resposta para que sejam gravados no navegador.
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Importante: não execute nada entre createServerClient e a chamada de auth,
  // para que a renovação da sessão seja gravada nos cookies acima.
  const { data } = await supabase.auth.getSession();

  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(path));

  if (!data.session && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    if (pathname === "/") {
      // Sem login, a raiz mostra a tela de entrada na própria URL (sem redirecionar).
      const rewrite = NextResponse.rewrite(url);
      for (const cookie of response.cookies.getAll()) rewrite.cookies.set(cookie);
      rewrite.headers.set("Cache-Control", "private, no-store");
      return rewrite;
    }
    return NextResponse.redirect(url);
  }

  if (data.session && pathname === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  // Páginas autenticadas nunca devem ser cacheadas por CDN/proxy.
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  // Ignora arquivos estáticos, imagens, favicon e o caminho do proxy opcional do Supabase.
  matcher: ["/((?!_next/static|_next/image|icon\\.svg|supabase/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)"],
};
