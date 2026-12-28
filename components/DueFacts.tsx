import { Icon } from "@/components/Icon";
import { describeDays, describeKm, type Due } from "@/lib/dues";
import { formatDatePT, formatKm } from "@/lib/format";

/**
 * Linhas de prazo de um serviço.
 *  - mode="live" (padrão): mostra quanto falta/atrasou em relação a hoje e à quilometragem atual.
 *  - mode="static": mostra apenas o prazo gerado pelo registro (usado no histórico).
 */
export function DueFacts({ due, mode = "live" }: { due: Due; mode?: "live" | "static" }) {
  const items: { icon: "calendar" | "gauge"; text: string }[] = [];

  if (due.dueDate) {
    const rest = mode === "live" && due.daysLeft !== null ? `, ${describeDays(due.daysLeft)}` : "";
    items.push({ icon: "calendar", text: `Vence em ${formatDatePT(due.dueDate)}${rest}` });
  }
  if (due.dueKm !== null) {
    const rest =
      mode === "live"
        ? `, ${due.kmLeft === null ? "informe a quilometragem atual do veículo" : describeKm(due.kmLeft)}`
        : "";
    items.push({ icon: "gauge", text: `${formatKm(due.dueKm)} km${rest}` });
  }

  if (items.length === 0) {
    return <p className="text-sm text-zinc-500">Sem prazo definido.</p>;
  }

  return (
    <div className="flex flex-col gap-1 text-sm text-zinc-600 sm:flex-row sm:flex-wrap sm:gap-x-5">
      {items.map((item) => (
        <span key={item.icon} className="inline-flex items-center gap-1.5 tabular-nums">
          <Icon name={item.icon} className="h-4 w-4 shrink-0 text-zinc-400" />
          {item.text}
        </span>
      ))}
    </div>
  );
}
