import Link from "next/link";
import { notFound } from "next/navigation";

import { deleteMaintenance } from "@/app/actions/maintenances";
import { Icon } from "@/components/Icon";
import { ButtonLink, cn } from "@/components/Button";
import { StatusBadge } from "@/components/StatusBadge";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { DueFacts } from "@/components/DueFacts";
import { Notice } from "@/components/Notice";
import { getMaintenance, getVehicle } from "@/lib/data";
import { computeDue } from "@/lib/dues";
import { noticeFrom } from "@/lib/flash";
import { formatCurrency, formatKm, formatDatePT } from "@/lib/format";
import { getToday, requireUser } from "@/lib/session";

export const metadata = { title: "Detalhes da manutenção" };

/** Detalhes completos de um registro (incluindo observações) e suas ações. */
export default async function MaintenancePage({ params, searchParams }: PageProps<"/veiculos/[id]/manutencao/[registro]">) {
  const user = await requireUser();
  const { id, registro } = await params;
  const today = await getToday();
  const notice = noticeFrom(await searchParams);

  const vehicle = await getVehicle(user.id, id);
  const record = vehicle ? await getMaintenance(user.id, vehicle.id, registro) : null;
  if (!vehicle || !record) notFound();

  const base = `/veiculos/${vehicle.id}`;
  const due = computeDue(record, today, vehicle.current_km);

  return (
    <div className="mx-auto max-w-3xl">
      <Notice notice={notice} />

      <Link href={base} className="mb-3 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900">
        <Icon name="arrowLeft" className="h-4 w-4" />
        {vehicle.name}
      </Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900">{record.service}</h1>
          <p className="mt-1 text-zinc-500">
            Manutenção em {formatDatePT(record.performed_on)} · {vehicle.name}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 sm:justify-end">
          <ButtonLink href={`${base}/manutencao/nova?de=${record.id}`} kind="primary">
            <Icon name="plus" className="h-4 w-4" />
            Registrar nova manutenção
          </ButtonLink>
          <ButtonLink href={`${base}/manutencao/${record.id}/editar`}>
            <Icon name="pencil" className="h-4 w-4" />
            Editar
          </ButtonLink>
          <ConfirmDialog
            title="Excluir registro?"
            message={
              <>
                O registro de <strong>{record.service}</strong> em {formatDatePT(record.performed_on)} será excluído e os próximos
                prazos serão recalculados. Esta ação não pode ser desfeita.
              </>
            }
            confirmLabel="Excluir registro"
            onConfirm={deleteMaintenance.bind(null, vehicle.id, record.id)}
            trigger={
              <>
                <Icon name="trash" className="h-4 w-4" />
                Excluir
              </>
            }
          />
        </div>
      </div>

      <dl className="mt-6 grid gap-5 rounded-xl border border-zinc-200 bg-white p-5 sm:grid-cols-2 sm:p-8">
        <Field label="Data">
          {formatDatePT(record.performed_on)}
        </Field>
        <Field label="Quilometragem">{formatKm(record.km)} km</Field>
        <Field label="Intervalo para a próxima">
          {[record.interval_months ? `${record.interval_months} ${record.interval_months === 1 ? "mês" : "meses"}` : null, record.interval_km ? `${formatKm(record.interval_km)} km` : null]
            .filter(Boolean)
            .join(" + ")}
        </Field>
        <Field label="Custo">{record.cost === null ? <span className="text-zinc-400">Não informado</span> : formatCurrency(record.cost)}</Field>
        <Field label="Próximo prazo gerado" className="sm:col-span-2">
          <DueFacts due={due} mode="static" />
        </Field>
        <Field label="Observações" className="sm:col-span-2">
          {record.notes ? (
            <p className="whitespace-pre-wrap text-zinc-700">{record.notes}</p>
          ) : (
            <span className="text-zinc-400">Nenhuma observação.</span>
          )}
        </Field>
      </dl>

      <div
        className={cn(
          "mt-6 flex flex-col gap-3 rounded-xl border p-5 sm:flex-row sm:items-center sm:justify-between",
          due.status === "late" ? "border-red-200 bg-red-50" : due.status === "upcoming" ? "border-amber-200 bg-amber-50" : "border-emerald-100 bg-emerald-50",
        )}
      >
        <div>
          <p className="text-sm text-zinc-600">Situação deste prazo hoje</p>
          <div className="mt-1">
            <DueFacts due={due} />
          </div>
        </div>
        <StatusBadge status={due.status} />
      </div>
    </div>
  );
}

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <dt className="text-sm font-medium text-zinc-500">{label}</dt>
      <dd className="mt-1 text-base text-zinc-900">{children}</dd>
    </div>
  );
}
