import { notFound } from "next/navigation";

import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { VehicleForm } from "@/components/VehicleForm";
import { getVehicle } from "@/lib/data";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Editar veículo" };

export default async function EditVehiclePage({ params }: PageProps<"/veiculos/[id]/editar">) {
  const user = await requireUser();
  const { id } = await params;
  const vehicle = await getVehicle(user.id, id);
  if (!vehicle) notFound();

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Editar veículo" description={`Altere os dados de ${vehicle.name}.`} />
      <div className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-8">
        <VehicleForm vehicle={vehicle} cancelHref={`/veiculos/${vehicle.id}`} />
      </div>
      <p className="mt-4 flex items-start gap-2 text-sm text-zinc-500">
        <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" />
        A quilometragem atual também pode ser ajustada no topo da página do veículo.
      </p>
    </div>
  );
}
