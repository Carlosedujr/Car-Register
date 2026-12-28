import { Icon } from "@/components/Icon";

/** Exibido quando as variáveis de ambiente do Supabase ainda não foram configuradas. */
export function SetupNotice({ standalone = false }: { standalone?: boolean }) {
  return (
    <div className={standalone ? "mx-auto w-full max-w-2xl px-4 py-16" : "py-6"}>
      <div className="rounded-2xl border border-amber-200 bg-white p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
            <Icon name="settings" className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-semibold text-zinc-900">Conecte o Supabase para começar</h1>
            <p className="mt-1 text-sm text-zinc-600">
              O aplicativo está funcionando, mas ainda sem as chaves do banco de dados. Três passos resolvem:
            </p>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-zinc-700">
              <li>
                Crie um projeto em <strong>supabase.com</strong> e execute o arquivo{" "}
                <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs">supabase/migrations/0001_init.sql</code> no
                SQL Editor.
              </li>
              <li>
                Defina <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs">NEXT_PUBLIC_SUPABASE_URL</code> e{" "}
                <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> (no
                arquivo <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs">.env.local</code> ou nas variáveis de
                ambiente do Vercel).
              </li>
              <li>Desative &ldquo;Confirm email&rdquo; em Authentication → Providers → Email, para que o código de acesso chegue sempre.</li>
            </ol>
            <p className="mt-4 text-sm text-zinc-500">O passo a passo completo está no arquivo README.md do projeto.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
