import Link from "next/link";
import type { ReactNode } from "react";

import { Icon, type IconName } from "@/components/Icon";
import { buttonClass } from "@/components/Button";

export function EmptyState({
  icon,
  title,
  text,
  action,
  children,
}: {
  icon: IconName;
  title: string;
  text: string;
  action?: { href: string; label: string };
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center">
      <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-600">
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <h3 className="text-lg font-semibold text-zinc-900">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-zinc-500">{text}</p>
      {action ? (
        <Link href={action.href} className={buttonClass("primary", "md") + " mt-5"}>
          {action.label}
        </Link>
      ) : null}
      {children}
    </div>
  );
}
