import { notFound } from "next/navigation";

import { saveMaintenance } from "@/app/actions/maintenances";
import { MaintenanceForm } from "@/components/MaintenanceForm";
import { PageHeader } from "@/components/PageHeader";
import { getMaintenance, getVehicle, listMaintenances } from "@/lib/data";
import { formatDatePT } from "@/lib/format";
import { getToday, requireUser } from "@/lib/session";

export const metadata = { title: "Editar manutenção" };

export default async function EditMaintenancePage({ params }: PageProps<"/veiculos/[id]/manutencao/[registro]/editar">) {
  const user = await requireUser();
  const today = await getToday();
  const { id, registro } = await params;

  const vehicle = await getVehicle(user.id, id);
  const record = vehicle ? await getMaintenance(user.id, vehicle.id, registro) : null;
  if (!vehicle || !record) notFound();

  const records = await listMaintenances([vehicle.id]);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title={`Editar ${record.service}`}
        description={`Corrija os dados da manutenção de ${formatDatePT(record.performed_on)} em ${vehicle.name}.`}
      />
      <div className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-8">
        <MaintenanceForm
          vehicle={vehicle}
          records={records}
          record={record}
          action={saveMaintenance}
          cancelHref={`/veiculos/${vehicle.id}`}
          today={today}
        />
      </div>
    </div>
  );
}
