import { Header } from "@/components/Header";
import { Container } from "@/components/Button";
import { SetupNotice } from "@/components/SetupNotice";
import { isAdmin } from "@/lib/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { requireUser } from "@/lib/session";

/** Layout das páginas autenticadas: cabeçalho com navegação, e-mail e "Sair". */
export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  if (!isSupabaseConfigured()) {
    return (
      <main className="flex-1">
        <Container className="py-10">
          <SetupNotice />
        </Container>
      </main>
    );
  }

  const user = await requireUser();

  return (
    <>
      <Header email={user.email ?? ""} admin={isAdmin(user.email)} />
      <main className="flex-1">
        <Container className="py-6 sm:py-8">{children}</Container>
      </main>
      <footer className="border-t border-zinc-200 py-6 text-center text-xs text-zinc-500">
        Car Register · histórico e próximos prazos de manutenção do seu carro
      </footer>
    </>
  );
}
