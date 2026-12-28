import Link from "next/link";

import { Icon } from "@/components/Icon";
import { ButtonLink, cn } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { Notice } from "@/components/Notice";
import { PageHeader } from "@/components/PageHeader";
import { listMaintenances, listVehicles } from "@/lib/data";
import { computeUpcoming } from "@/lib/dues";
import { noticeFrom } from "@/lib/flash";
import { describeVehicle, formatKm, plural } from "@/lib/format";
import { getToday, requireUser } from "@/lib/session";

export const metadata = { title: "Meus veículos" };

/** Lista dos veículos do usuário, cada um levando ao detalhe com seu histórico. */
export default async function VehiclesPage({ searchParams }: PageProps<"/veiculos">) {
  const user = await requireUser();
  const today = await getToday();
  const notice = noticeFrom(await searchParams);

  const vehicles = await listVehicles(user.id);
  const records = vehicles.length > 0 ? await listMaintenances(vehicles.map((vehicle) => vehicle.id)) : [];

  return (
    <div>
      <Notice notice={notice} />
      <PageHeader
        title="Meus veículos"
        description="Cadastre seus carros e acompanhe o histórico de cada um separadamente."
        actions={
          <ButtonLink href="/veiculos/nova" kind="primary">
            <Icon name="plus" className="h-4 w-4" />
            Adicionar veículo
          </ButtonLink>
        }
      />

      {vehicles.length === 0 ? (
        <EmptyState
          icon="car"
          title="Nenhum veículo cadastrado"
          text="Adicione seu carro com nome, marca, modelo e quilometragem atual para começar a registrar as manutenções."
          action={{ href: "/veiculos/nova", label: "Adicionar veículo" }}
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {vehicles.map((vehicle) => {
            const own = records.filter((record) => record.vehicle_id === vehicle.id);
            const upcoming = computeUpcoming(own, today, vehicle.current_km);
            const late = upcoming.filter((due) => due.status === "late").length;
            return (
              <li key={vehicle.id}>
                <div className="flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                  <Link href={`/veiculos/${vehicle.id}`} className="min-w-0 flex-1">
                    <p className="font-semibold text-zinc-900 hover:underline">{vehicle.name}</p>
                    <p className="text-sm text-zinc-500">{describeVehicle(vehicle)}</p>
                    <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-zinc-600">
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Icon name="gauge" className="h-4 w-4 text-zinc-400" />
                        {vehicle.current_km === null ? "Quilometragem não informada" : `${formatKm(vehicle.current_km)} km`}
                      </span>
                      <span className="tabular-nums">
                        {own.length === 0
                          ? "Sem manutenções registradas"
                          : `${own.length} ${plural(own.length, "manutenção registrada", "manutenções registradas")}`}
                      </span>
                    </p>
                  </Link>
                  <div className="flex items-center gap-4 sm:shrink-0">
                    <span className={cn("text-sm", late > 0 ? "font-medium text-red-600" : "text-zinc-600")}>
                      {upcoming.length === 0
                        ? "Nenhum prazo definido"
                        : `${upcoming.length} ${plural(upcoming.length, "manutenção pendente", "manutenções pendentes")}`}
                    </span>
                    <Link
                      href={`/veiculos/${vehicle.id}`}
                      className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline"
                    >
                      Ver veículo
                      <Icon name="chevronRight" className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
