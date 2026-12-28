import Link from "next/link";

import { Icon } from "@/components/Icon";
import { ButtonLink, cn } from "@/components/Button";
import { DueFacts } from "@/components/DueFacts";
import { EmptyState } from "@/components/EmptyState";
import { Notice } from "@/components/Notice";
import { PageHeader, SectionTitle } from "@/components/PageHeader";
import { RegisterMaintenanceLink } from "@/components/RegisterMaintenanceLink";
import { StatusBadge } from "@/components/StatusBadge";
import { listMaintenances, listVehicles } from "@/lib/data";
import { computeUpcoming, sortByUrgency, type Status } from "@/lib/dues";
import { noticeFrom } from "@/lib/flash";
import { describeVehicle, formatKm, plural } from "@/lib/format";
import { getToday, requireUser } from "@/lib/session";

const STAT_LABELS: Record<Status, string> = { late: "Atrasadas", upcoming: "Próximas", ok: "Em dia" };
const STAT_COLORS: Record<Status, string> = { late: "text-red-600", upcoming: "text-amber-600", ok: "text-emerald-600" };

export const metadata = { title: "Painel" };

/** Painel: próximas manutenções de todos os veículos, ordenadas por urgência. */
export default async function DashboardPage({ searchParams }: PageProps<"/">) {
  const user = await requireUser();
  const today = await getToday();
  const notice = noticeFrom(await searchParams);

  const vehicles = await listVehicles(user.id);
  const records = vehicles.length > 0 ? await listMaintenances(vehicles.map((vehicle) => vehicle.id)) : [];

  const contexts = vehicles.map((vehicle) => ({
    vehicle,
    upcoming: computeUpcoming(
      records.filter((record) => record.vehicle_id === vehicle.id),
      today,
      vehicle.current_km,
    ),
  }));

  const items = sortByUrgency(
    contexts.flatMap((context) => context.upcoming.map((due) => ({ ...due, vehicle: context.vehicle }))),
  );

  const counts: Record<Status, number> = { late: 0, upcoming: 0, ok: 0 };
  for (const item of items) counts[item.status] += 1;

  return (
    <div>
      <Notice notice={notice} />

      <PageHeader
        title="Painel"
        description="Próximas manutenções dos seus veículos, ordenadas por urgência."
        actions={
          vehicles.length > 0 ? (
            <>
              <RegisterMaintenanceLink vehicles={vehicles} />
              <ButtonLink href="/veiculos/nova">
                <Icon name="car" className="h-4 w-4" />
                Adicionar veículo
              </ButtonLink>
            </>
          ) : (
            <ButtonLink href="/veiculos/nova" kind="primary">
              <Icon name="plus" className="h-4 w-4" />
              Adicionar veículo
            </ButtonLink>
          )
        }
      />

      {vehicles.length === 0 ? (
        <EmptyState
          icon="car"
          title="Adicione seu carro para começar a registrar as manutenções"
          text="Cadastre o veículo com nome, marca, modelo e quilometragem atual. Depois, registre cada manutenção e o próximo prazo é calculado automaticamente."
          action={{ href: "/veiculos/nova", label: "Adicionar veículo" }}
        />
      ) : (
        <>
          <dl className="mb-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-zinc-200 bg-zinc-200 sm:grid-cols-4">
            {(
              [
                { key: "vehicles", label: "Veículos", value: vehicles.length, color: "text-zinc-900" },
                ...(["late", "upcoming", "ok"] as Status[]).map((status) => ({
                  key: status,
                  label: STAT_LABELS[status],
                  value: counts[status],
                  color: STAT_COLORS[status],
                })),
              ] as const
            ).map((stat) => (
              <div key={stat.key} className="bg-white px-5 py-4">
                <dt className="text-sm text-zinc-500">{stat.label}</dt>
                <dd className={cn("mt-1 text-2xl font-semibold tabular-nums", stat.color)}>{stat.value}</dd>
              </div>
            ))}
          </dl>

          <section className="mb-10">
            <SectionTitle title="Próximas manutenções" meta={items.length > 0 ? `${items.length} ${plural(items.length, "serviço", "serviços")}` : undefined} />
            {items.length === 0 ? (
              <EmptyState icon="wrench" title="Nada pendente no momento" text="Quando você registrar uma manutenção com intervalo em meses ou em km, o próximo prazo aparece aqui.">
                <div className="mt-5">
                  <RegisterMaintenanceLink vehicles={vehicles} />
                </div>
              </EmptyState>
            ) : (
              <ul className="flex flex-col gap-3">
                {items.map((item) => (
                  <li key={`${item.vehicle.id}-${item.recordId}`}>
                    <Link
                      href={`/veiculos/${item.vehicle.id}`}
                      className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 transition-colors hover:border-zinc-300 hover:bg-zinc-50 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-zinc-900">{item.service}</span>
                          <StatusBadge status={item.status} />
                        </div>
                        <p className="mt-0.5 text-sm text-zinc-500">{item.vehicle.name}</p>
                        <div className="mt-2">
                          <DueFacts due={item} />
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-blue-600">
                        Ver veículo
                        <Icon name="chevronRight" className="h-4 w-4" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <SectionTitle
              title="Seus veículos"
              meta={
                <Link href="/veiculos" className="text-sm font-medium text-zinc-700 hover:text-zinc-900">
                  Gerenciar veículos
                </Link>
              }
            />
            <ul className="flex flex-col gap-3">
              {contexts.map(({ vehicle, upcoming }) => {
                const late = upcoming.filter((due) => due.status === "late").length;
                return (
                  <li key={vehicle.id}>
                    <Link
                      href={`/veiculos/${vehicle.id}`}
                      className="flex flex-col gap-2 rounded-xl border border-zinc-200 bg-white p-4 transition-colors hover:border-zinc-300 hover:bg-zinc-50 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-zinc-900">{vehicle.name}</p>
                        <p className="text-sm text-zinc-500">
                          {describeVehicle(vehicle)}
                          {vehicle.current_km !== null ? ` · ${formatKm(vehicle.current_km)} km` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <span className={cn(late > 0 ? "font-medium text-red-600" : "text-zinc-600")}>
                          {upcoming.length === 0
                            ? "Nenhuma manutenção pendente"
                            : `${upcoming.length} ${plural(upcoming.length, "manutenção pendente", "manutenções pendentes")}${late > 0 ? ` (${late} ${plural(late, "atrasada", "atrasadas")})` : ""}`}
                        </span>
                        <Icon name="chevronRight" className="h-4 w-4 text-zinc-400" />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
