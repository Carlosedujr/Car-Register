import type { ButtonHTMLAttributes, AnchorHTMLAttributes, ReactNode } from "react";

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export type ButtonKind = "primary" | "secondary" | "danger" | "ghost";

const KIND: Record<ButtonKind, string> = {
  primary: "bg-zinc-900 text-white hover:bg-zinc-700 focus-visible:outline-zinc-900",
  secondary: "border border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100 focus-visible:outline-zinc-900",
  danger: "bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600",
  ghost: "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-zinc-900",
};

export function buttonClass(kind: ButtonKind = "secondary", size: "sm" | "md" = "md"): string {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap transition-colors",
    "focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-60",
    size === "md" ? "px-4 py-2.5 text-sm" : "px-3 py-1.5 text-sm",
    KIND[kind],
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { kind?: ButtonKind; size?: "sm" | "md" };
type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { kind?: ButtonKind; size?: "sm" | "md"; children: ReactNode };

export function Button({ kind = "secondary", size = "md", className, type = "button", ...rest }: ButtonProps) {
  return <button type={type} className={cn(buttonClass(kind, size), className)} {...rest} />;
}

export function ButtonLink({ kind = "secondary", size = "md", className, ...rest }: LinkProps) {
  return <a className={cn(buttonClass(kind, size), className)} {...rest} />;
}

/** Largura máxima padrão das páginas. */
export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-5xl px-4 sm:px-6", className)}>{children}</div>;
}
