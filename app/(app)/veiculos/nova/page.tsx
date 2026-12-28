import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { VehicleForm } from "@/components/VehicleForm";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Adicionar veículo" };

export default async function NewVehiclePage() {
  await requireUser();

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Adicionar veículo"
        description="Cadastre o carro com um apelido, marca, modelo e a quilometragem atual."
      />
      <div className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-8">
        <VehicleForm cancelHref="/veiculos" />
      </div>
      <p className="mt-4 flex items-start gap-2 text-sm text-zinc-500">
        <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0" />
        Depois de adicionar, registre a primeira manutenção para definir os próximos prazos.
      </p>
    </div>
  );
}
