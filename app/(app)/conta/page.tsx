import { changePassword } from "@/app/actions/account";
import { ActionForm } from "@/components/ActionForm";
import { PageHeader } from "@/components/PageHeader";
import { PasswordField } from "@/components/PasswordField";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Minha conta" };

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <div>
      <PageHeader title="Minha conta" description={user.email ?? ""} />
      <div className="max-w-md rounded-xl border border-zinc-200 bg-white p-5">
        <ActionForm action={changePassword} submitLabel="Trocar senha">
          <PasswordField id="current" name="current" label="Senha atual" current />
          <PasswordField id="password" label="Nova senha" />
        </ActionForm>
      </div>
    </div>
  );
}
