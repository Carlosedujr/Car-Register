import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";

/**
 * Destino do link de acesso enviado por e-mail (quando a pessoa clica no link
 * em vez de digitar o código). Troca o código do link pela sessão e vai ao Painel.
 */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;

  const loginUrl = new URL("/login", request.url);
  let failed = true;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    failed = Boolean(error);
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    failed = Boolean(error);
  }

  if (failed) {
    loginUrl.searchParams.set("erro", "codigo-invalido");
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.redirect(new URL("/", request.url));
}
