/** Tradução de erros do Supabase Auth para mensagens claras em português. */

interface AuthErrorLike {
  code?: string;
  message?: string;
}

export function authErrorMessage(error: AuthErrorLike): string {
  switch (error.code) {
    case "otp_expired":
    case "invalid_otp":
      return "Código inválido ou expirado. Confira os dígitos ou peça um novo código.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente de novo.";
    case "email_address_invalid":
    case "email_address_not_authorized":
      return "Este e-mail não pode ser usado para entrar.";
    case "validation_failed":
      return "Confira o e-mail informado e tente de novo.";
    case "user_banned":
      return "Esta conta está bloqueada.";
    default:
      break;
  }

  const message = error.message ?? "";
  if (/network|fetch|failed to fetch/i.test(message)) {
    return "Não foi possível conectar. Verifique sua internet e tente de novo.";
  }
  return "Não foi possível concluir o login. Tente de novo.";
}

interface DbErrorLike {
  code?: string;
}

export function dbErrorMessage(error: DbErrorLike): string {
  if (error.code === "23514") return "Os dados não passaram na validação. Confira os campos e tente de novo.";
  if (error.code === "42501") return "Você não tem permissão para fazer esta operação.";
  return "Não foi possível salvar. Tente de novo em instantes.";
}
