/** Mensagens de confirmação/erro exibidas após um redirecionamento (?ok=… ou ?erro=…). */

const OK_MESSAGES: Record<string, string> = {
  "veiculo-criado": "Veículo adicionado com sucesso.",
  "veiculo-atualizado": "Veículo atualizado com sucesso.",
  "veiculo-excluido": "Veículo e histórico de manutenções excluídos.",
  "manutencao-criada": "Manutenção registrada. O próximo prazo já foi atualizado.",
  "manutencao-atualizada": "Manutenção atualizada. O próximo prazo já foi atualizado.",
  "manutencao-excluida": "Registro excluído. Os próximos prazos foram recalculados.",
};

const ERROR_MESSAGES: Record<string, string> = {
  "codigo-invalido": "O link ou código de acesso é inválido ou expirou. Peça um novo código.",
};

export interface Notice {
  kind: "ok" | "error";
  text: string;
}

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function noticeFrom(searchParams: SearchParams): Notice | null {
  const ok = first(searchParams.ok);
  if (ok && ok in OK_MESSAGES) return { kind: "ok", text: OK_MESSAGES[ok] };
  const erro = first(searchParams.erro);
  if (erro && erro in ERROR_MESSAGES) return { kind: "error", text: ERROR_MESSAGES[erro] };
  return null;
}
