import { Icon } from "@/components/Icon";
import { cn } from "@/components/Button";
import type { Notice } from "@/lib/flash";

export function Notice({ notice, className }: { notice: Notice | null; className?: string }) {
  if (!notice) return null;
  const ok = notice.kind === "ok";
  return (
    <div
      role={ok ? "status" : "alert"}
      className={cn(
        "mb-4 flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm",
        ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800",
        className,
      )}
    >
      <Icon name={ok ? "check" : "alert"} className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{notice.text}</span>
    </div>
  );
}

/** Erro genérico retornado por uma ação (problema de salvamento, permissão etc.). */
export function FormError({ message, className }: { message?: string; className?: string }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800",
        className ?? "mb-4",
      )}
    >
      <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
