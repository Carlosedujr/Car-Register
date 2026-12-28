"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { dbErrorMessage } from "@/lib/auth-errors";
import { getVehicle } from "@/lib/data";
import { addDaysISO, todayISO } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { formValues, parseMaintenance, type FieldErrors } from "@/lib/validation";
import { requireUser } from "@/lib/session";

export interface MaintenanceFormState {
  fieldErrors?: FieldErrors;
  error?: string;
}

export interface MaintenanceTarget {
  vehicleId: string;
  /** null = nova manutenção. */
  recordId: string | null;
}

/** Cria ou atualiza uma manutenção do veículo do usuário autenticado. */
export async function saveMaintenance(target: MaintenanceTarget, formData: FormData): Promise<MaintenanceFormState> {
  const user = await requireUser();
  const vehicle = await getVehicle(user.id, target.vehicleId);
  if (!vehicle) return { error: "Veículo não encontrado." };

  // Tolerância de 1 dia no servidor para não rejeitar "hoje" por diferença de fuso horário.
  const maxDate = addDaysISO(todayISO("UTC"), 1) ?? todayISO("UTC");
  const parsed = parseMaintenance(formValues(formData), { maxDate });
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors };

  const payload = { ...parsed.data, vehicle_id: target.vehicleId };
  const supabase = await createClient();

  if (target.recordId) {
    const { error, data } = await supabase
      .from("maintenances")
      .update(payload)
      .eq("id", target.recordId)
      .eq("vehicle_id", target.vehicleId)
      .select("id");
    if (error) return { error: dbErrorMessage(error) };
    if (data.length === 0) return { error: "Registro não encontrado." };
    revalidatePath("/", "layout");
    redirect(`/veiculos/${target.vehicleId}?ok=manutencao-atualizada`);
  }

  const { error } = await supabase.from("maintenances").insert(payload).select("id");
  if (error) return { error: dbErrorMessage(error) };

  revalidatePath("/", "layout");
  redirect(`/veiculos/${target.vehicleId}?ok=manutencao-criada`);
}

export interface DeleteState {
  error?: string;
}

/** Exclui um registro. Os próximos prazos são recalculados automaticamente na leitura. */
export async function deleteMaintenance(vehicleId: string, recordId: string): Promise<DeleteState> {
  const user = await requireUser();
  const vehicle = await getVehicle(user.id, vehicleId);
  if (!vehicle) return { error: "Veículo não encontrado." };

  const supabase = await createClient();
  const { error, data } = await supabase
    .from("maintenances")
    .delete()
    .eq("id", recordId)
    .eq("vehicle_id", vehicleId)
    .select("id");
  if (error) return { error: dbErrorMessage(error) };
  if (data.length === 0) return { error: "Registro não encontrado." };

  revalidatePath("/", "layout");
  redirect(`/veiculos/${vehicleId}?ok=manutencao-excluida`);
}
