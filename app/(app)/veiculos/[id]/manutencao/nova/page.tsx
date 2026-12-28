import { notFound } from "next/navigation";

import { saveMaintenance } from "@/app/actions/maintenances";
import { MaintenanceForm } from "@/components/MaintenanceForm";
import { PageHeader } from "@/components/PageHeader";
import { getVehicle, listMaintenances } from "@/lib/data";
import { getToday, requireUser } from "@/lib/session";

export const metadata = { title: "Nova manutenção" };

/**
 * Formulário de nova manutenção. `?de=<id>` abre o formulário já preenchido a
 * partir de um registro anterior (serviço e intervalos copiados).
 */
export default async function NewMaintenancePage({ params, searchParams }: PageProps<"/veiculos/[id]/manutencao/nova">) {
  const user = await requireUser();
  const today = await getToday();
  const { id } = await params;
  const { de } = await searchParams;

  const vehicle = await getVehicle(user.id, id);
  if (!vehicle) notFound();

  const records = await listMaintenances([vehicle.id]);
  const fromId = typeof de === "string" ? de : undefined;
  const from = fromId ? records.find((record) => record.id === fromId) : undefined;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title={from ? `Nova manutenção · ${from.service}` : "Nova manutenção"}
        description={`Registre um serviço feito em ${vehicle.name}. O próximo prazo é calculado a partir do intervalo informado.`}
      />
      <div className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-8">
        <MaintenanceForm
          vehicle={vehicle}
          records={records}
          from={from}
          action={saveMaintenance}
          cancelHref={`/veiculos/${vehicle.id}`}
          today={today}
        />
      </div>
    </div>
  );
}
