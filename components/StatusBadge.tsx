import { Icon, type IconName } from "@/components/Icon";
import { cn } from "@/components/Button";
import { STATUS_LABEL, type Status } from "@/lib/dues";

const STYLES: Record<Status, string> = {
  late: "bg-red-50 text-red-700 ring-red-600/20",
  upcoming: "bg-amber-50 text-amber-800 ring-amber-600/20",
  ok: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
};

const ICONS: Record<Status, IconName> = { late: "alert", upcoming: "clock", ok: "check" };

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap",
        STYLES[status],
        className,
      )}
    >
      <Icon name={ICONS[status]} className="h-3.5 w-3.5" />
      {STATUS_LABEL[status]}
    </span>
  );
}
