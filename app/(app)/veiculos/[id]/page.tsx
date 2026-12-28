import Link from "next/link";
import { notFound } from "next/navigation";

import { deleteMaintenance } from "@/app/actions/maintenances";
import { deleteVehicle } from "@/app/actions/vehicles";
import { Icon } from "@/components/Icon";
import { ButtonLink, cn } from "@/components/Button";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { DueFacts } from "@/components/DueFacts";
import { EmptyState } from "@/components/EmptyState";
import { KmQuickUpdate } from "@/components/KmQuickUpdate";
import { Notice } from "@/components/Notice";
import { SectionTitle } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { getVehicle, listMaintenances } from "@/lib/data";
import { computeDue, computeUpcoming, sortHistory } from "@/lib/dues";
import { noticeFrom } from "@/lib/flash";
import { formatKm, formatDatePT, formatCurrency, plural } from "@/lib/format";
import { getToday, requireUser } from "@/lib/session";
import type { Maintenance } from "@/lib/types";

export const metadata = { title: "Veículo" };

/** Detalhe do veículo: próximos prazos por serviço e histórico completo. */
export default async function VehiclePage({ params, searchParams }: PageProps<"/veiculos/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const today = await getToday();
  const notice = noticeFrom(await searchParams);

  const vehicle = await getVehicle(user.id, id);
  if (!vehicle) notFound();

  const records = await listMaintenances([vehicle.id]);
  const upcoming = computeUpcoming(records, today, vehicle.current_km);
  const history = sortHistory(records);
  const base = `/veiculos/${vehicle.id}`;

  return (
    <div>
      <Notice notice={notice} />

      <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <Link href="/veiculos" className="mb-3 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900">
            <Icon name="arrowLeft" className="h-4 w-4" />
            Meus veículos
          </Link>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900">{vehicle.name}</h1>
          <p className="mt-1 text-zinc-500">
            {[vehicle.brand, vehicle.model].filter(Boolean).join(" ")}
            {vehicle.year ? ` · ${vehicle.year}` : ""}
          </p>
          <KmQuickUpdate vehicle={vehicle} />
        </div>
        <div className="flex flex-wrap gap-2 sm:justify-end">
          <ButtonLink href={`${base}/manutencao/nova`} kind="primary">
            <Icon name="plus" className="h-4 w-4" />
            Nova manutenção
          </ButtonLink>
          <ButtonLink href={`${base}/editar`}>
            <Icon name="pencil" className="h-4 w-4" />
            Editar veículo
          </ButtonLink>
          <ConfirmDialog
            title="Excluir veículo?"
            message={
              <>
                O histórico de manutenções de <strong>{vehicle.name}</strong> também será excluído. Esta ação não pode ser
                desfeita.
              </>
            }
            confirmLabel="Excluir veículo"
            onConfirm={deleteVehicle.bind(null, vehicle.id)}
            trigger={
              <>
                <Icon name="trash" className="h-4 w-4" />
                Excluir veículo
              </>
            }
          />
        </div>
      </div>

      <section className="mb-10">
        <SectionTitle
          title="Próximas manutenções"
          meta={upcoming.length > 0 ? `${upcoming.length} ${plural(upcoming.length, "serviço", "serviços")}` : undefined}
        />
        {upcoming.length === 0 ? (
          <EmptyState
            icon="wrench"
            title={records.length === 0 ? "Nenhuma manutenção registrada" : "Nenhum prazo definido"}
            text={
              records.length === 0
                ? "Registre a primeira manutenção deste veículo para começar a acompanhar os próximos prazos."
                : "Quando um serviço for registrado com intervalo em meses ou em km, o próximo prazo aparece aqui."
            }
            action={{ href: `${base}/manutencao/nova`, label: "Registrar manutenção" }}
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {upcoming.map((due) => (
              <li
                key={due.recordId}
                className={cn(
                  "flex flex-col gap-3 rounded-xl border bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5",
                  due.status === "late" ? "border-red-200" : due.status === "upcoming" ? "border-amber-200" : "border-zinc-200",
                )}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-zinc-900">{due.service}</span>
                    <StatusBadge status={due.status} />
                  </div>
                  <div className="mt-2">
                    <DueFacts due={due} />
                  </div>
                </div>
                <ButtonLink href={`${base}/manutencao/nova?de=${due.recordId}`} size="sm">
                  <Icon name="plus" className="h-4 w-4" />
                  Registrar nova manutenção
                </ButtonLink>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <SectionTitle
          title="Histórico"
          meta={records.length > 0 ? `${records.length} ${plural(records.length, "registro", "registros")}` : undefined}
        />
        {history.length === 0 ? (
          <EmptyState
            icon="file"
            title="Sem registros ainda"
            text="O histórico de manutenções deste veículo aparecerá aqui, do mais recente para o mais antigo."
            action={{ href: `${base}/manutencao/nova`, label: "Registrar primeira manutenção" }}
          />
        ) : (
          <ul className="flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white">
            {history.map((record) => (
              <HistoryRow key={record.id} record={record} base={base} currentKm={vehicle.current_km} today={today} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function HistoryRow({ record, base, currentKm, today }: { record: Maintenance; base: string; currentKm: number | null; today: string }) {
  const due = computeDue(record, today, currentKm);
  return (
    <li className="flex flex-col gap-3 border-b border-zinc-100 p-4 last:border-b-0 sm:flex-row sm:items-start sm:justify-between sm:p-5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-semibold text-zinc-900">{record.service}</span>
          <span className="text-sm tabular-nums text-zinc-500">{formatDatePT(record.performed_on)}</span>
        </div>
        <p className="mt-0.5 text-sm text-zinc-600 tabular-nums">
          {formatKm(record.km)} km
          {record.cost !== null ? ` · ${formatCurrency(record.cost)}` : ""}
        </p>
        <div className="mt-2">
          <DueFacts due={due} mode="static" />
        </div>
      </div>
      <div className="flex flex-wrap gap-1 sm:shrink-0 sm:flex-col sm:items-end">
        <Link href={`${base}/manutencao/${record.id}`} className={cn("text-sm font-medium text-blue-600 hover:underline")}>
          Ver detalhes
        </Link>
        <Link href={`${base}/manutencao/${record.id}/editar`} className="text-sm font-medium text-zinc-700 hover:text-zinc-900 hover:underline">
          Editar
        </Link>
        <ConfirmDialog
          title="Excluir registro?"
          message={
            <>
              O registro de <strong>{record.service}</strong> em {formatDatePT(record.performed_on)} será excluído e os próximos
              prazos serão recalculados. Esta ação não pode ser desfeita.
            </>
          }
          confirmLabel="Excluir registro"
          onConfirm={deleteMaintenance.bind(null, record.vehicle_id, record.id)}
          trigger={
            <>
              <Icon name="trash" className="h-4 w-4" />
              Excluir
            </>
          }
          triggerClassName="text-sm"
        />
        <Link
          href={`${base}/manutencao/nova?de=${record.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 hover:text-zinc-900 hover:underline"
        >
          <Icon name="plus" className="h-4 w-4" />
          Registrar nova manutenção
        </Link>
      </div>
    </li>
  );
}
