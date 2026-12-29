export const MIN_PASSWORD_LENGTH = 8;

/** Devolve a mensagem de erro da senha, ou null se ela servir. */
export function passwordError(password: string): string | null {
  return password.length < MIN_PASSWORD_LENGTH ? `A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.` : null;
}
