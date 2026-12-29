import { createUser, resetPassword, setBlocked } from "@/app/actions/users";
import { ActionForm } from "@/components/ActionForm";
import { Button } from "@/components/Button";
import { FormField, inputClass } from "@/components/form";
import { FormError } from "@/components/Notice";
import { PageHeader, SectionTitle } from "@/components/PageHeader";
import { PasswordField } from "@/components/PasswordField";
import { createAdminClient, requireAdmin } from "@/lib/admin";

export const metadata = { title: "Usuários" };

/** Só o administrador chega aqui: libera, bloqueia e redefine senhas. */
export default async function UsersPage() {
  const me = await requireAdmin();
  const admin = createAdminClient();
  const result = admin ? await admin.auth.admin.listUsers({ perPage: 100 }) : null;
  const users = result?.data.users ?? [];

  return (
    <div>
      <PageHeader title="Usuários" description="Cada pessoa entra com a própria senha e vê apenas os próprios veículos." />
      {!admin || result?.error ? (
        <FormError message="Não foi possível listar os usuários. Confira a variável SUPABASE_SERVICE_ROLE_KEY." />
      ) : null}

      <section className="mb-10 max-w-md">
        <SectionTitle title="Dar acesso" />
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <ActionForm action={createUser} submitLabel="Criar acesso">
            <FormField label="E-mail" htmlFor="email">
              <input id="email" name="email" type="email" required autoComplete="off" className={inputClass} />
            </FormField>
            <PasswordField id="new-password" label="Senha inicial" />
          </ActionForm>
        </div>
      </section>

      <section>
        <SectionTitle title="Quem tem acesso" />
        <ul className="flex flex-col gap-3">
          {users.map((user) => {
            const blocked = Boolean(user.banned_until && new Date(user.banned_until) > new Date());
            return (
              <li key={user.id} className="rounded-xl border border-zinc-200 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-medium break-all text-zinc-900">
                    {user.email}
                    {user.id === me.id ? " (você)" : blocked ? " · bloqueado" : ""}
                  </span>
                  {user.id !== me.id ? (
                    <form action={setBlocked.bind(null, user.id, !blocked)}>
                      <Button type="submit" size="sm">{blocked ? "Reativar" : "Bloquear"}</Button>
                    </form>
                  ) : null}
                </div>
                {user.id !== me.id ? (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-sm text-blue-600">Redefinir senha</summary>
                    <div className="mt-3 max-w-sm">
                      <ActionForm action={resetPassword.bind(null, user.id)} submitLabel="Salvar senha">
                        <PasswordField id={`password-${user.id}`} label="Nova senha" />
                      </ActionForm>
                    </div>
                  </details>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
