import Link from "next/link";

import { Icon } from "@/components/Icon";
import { signOutAction } from "@/app/actions/auth";
import { Logo } from "@/components/Logo";
import { NavLinks } from "@/components/NavLinks";

/** Cabeçalho global do site autenticado. */
export function Header({ email, admin }: { email: string; admin: boolean }) {
  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 font-semibold text-zinc-900">
          <Logo />
          Car Register
        </Link>

        <NavLinks admin={admin} />

        <div className="flex items-center gap-2 sm:gap-3">
          <span className="hidden max-w-[220px] truncate text-sm text-zinc-500 md:block" title={email}>
            {email}
          </span>
          <form action={signOutAction}>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
            >
              <Icon name="logout" className="h-4 w-4" />
              Sair
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
