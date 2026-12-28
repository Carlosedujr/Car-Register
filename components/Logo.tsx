import { Icon } from "@/components/Icon";
import { cn } from "@/components/Button";

export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-white",
        className,
      )}
    >
      <Icon name="wrench" className="h-4 w-4" />
    </span>
  );
}
