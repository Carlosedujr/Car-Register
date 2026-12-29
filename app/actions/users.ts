"use server";

import { revalidatePath } from "next/cache";

import { createAdminClient, requireAdmin } from "@/lib/admin";
import { passwordError } from "@/lib/password";

export interface UserFormState {
  ok?: string;
  error?: string;
}

const MISSING_KEY = "Defina SUPABASE_SERVICE_ROLE_KEY nas variáveis de ambiente.";

/** Libera o acesso de uma nova pessoa, com uma senha inicial. */
export async function createUser(_: UserFormState, formData: FormData): Promise<UserFormState> {
  await requireAdmin();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const invalid = passwordError(password);
  if (invalid) return { error: invalid };

  const admin = createAdminClient();
  if (!admin) return { error: MISSING_KEY };
  const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) {
    return { error: error.code === "email_exists" ? "Já existe uma conta com este e-mail." : "Não foi possível criar o acesso." };
  }
  revalidatePath("/usuarios");
  return { ok: `Acesso criado para ${email}.` };
}

/** Redefine a senha de alguém que a esqueceu. */
export async function resetPassword(userId: string, _: UserFormState, formData: FormData): Promise<UserFormState> {
  await requireAdmin();
  const password = String(formData.get("password") ?? "");
  const invalid = passwordError(password);
  if (invalid) return { error: invalid };

  const admin = createAdminClient();
  if (!admin) return { error: MISSING_KEY };
  const { error } = await admin.auth.admin.updateUserById(userId, { password });
  return error ? { error: "Não foi possível trocar a senha." } : { ok: "Senha redefinida." };
}

/** Bloqueia ou reativa uma conta. Os dados da pessoa são preservados. */
export async function setBlocked(userId: string, blocked: boolean): Promise<void> {
  const current = await requireAdmin();
  const admin = createAdminClient();
  if (!admin || userId === current.id) return;
  const { error } = await admin.auth.admin.updateUserById(userId, { ban_duration: blocked ? "876000h" : "none" });
  if (error) throw error;
  revalidatePath("/usuarios");
}
