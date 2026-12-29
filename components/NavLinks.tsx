"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/components/Button";

const NAV_LINKS = [
  { href: "/", label: "Painel" },
  { href: "/veiculos", label: "Veículos" },
  { href: "/conta", label: "Conta" },
];

/** Links Painel / Veículos, com destaque para a página atual. */
export function NavLinks({ admin }: { admin: boolean }) {
  const links = admin ? [...NAV_LINKS, { href: "/usuarios", label: "Usuários" }] : NAV_LINKS;
  const pathname = usePathname();
  return (
    <nav aria-label="Principal" className="order-3 flex w-full gap-1 sm:order-none sm:w-auto">
      {links.map((link) => {
        const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              active ? "bg-zinc-100 text-zinc-900" : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
