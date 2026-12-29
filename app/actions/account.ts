"use server";

import { passwordError } from "@/lib/password";
import { requireUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import type { UserFormState } from "./users";

/** A própria pessoa troca a senha, confirmando a atual. */
export async function changePassword(_: UserFormState, formData: FormData): Promise<UserFormState> {
  const user = await requireUser();
  const current = String(formData.get("current") ?? "");
  const password = String(formData.get("password") ?? "");
  const invalid = passwordError(password);
  if (invalid) return { error: invalid };

  const supabase = await createClient();
  const check = await supabase.auth.signInWithPassword({ email: user.email!, password: current });
  if (check.error) return { error: "A senha atual não confere." };
  const { error } = await supabase.auth.updateUser({ password });
  return error ? { error: "Não foi possível trocar a senha. Use uma senha diferente da atual." } : { ok: "Senha alterada." };
}
