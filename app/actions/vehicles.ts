"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { dbErrorMessage } from "@/lib/auth-errors";
import { createClient } from "@/lib/supabase/server";
import { formValues, parseVehicle, type FieldErrors } from "@/lib/validation";
import { requireUser } from "@/lib/session";

export interface VehicleFormState {
  ok?: boolean;
  fieldErrors?: FieldErrors;
  error?: string;
}

/** Cria (vehicleId = null) ou atualiza um veículo do usuário autenticado. */
export async function saveVehicle(vehicleId: string | null, formData: FormData): Promise<VehicleFormState> {
  const user = await requireUser();
  const parsed = parseVehicle(formValues(formData));
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors };

  const supabase = await createClient();

  if (vehicleId) {
    const { error, data } = await supabase
      .from("vehicles")
      .update(parsed.data)
      .eq("id", vehicleId)
      .eq("user_id", user.id)
      .select("id");
    if (error) return { error: dbErrorMessage(error) };
    if (data.length === 0) return { error: "Veículo não encontrado." };
    revalidatePath("/", "layout");
    redirect(`/veiculos/${vehicleId}?ok=veiculo-atualizado`);
  }

  const { error, data } = await supabase
    .from("vehicles")
    .insert({ ...parsed.data, user_id: user.id })
    .select("id")
    .single();
  if (error) return { error: dbErrorMessage(error) };
  revalidatePath("/", "layout");
  redirect(`/veiculos/${data.id}?ok=veiculo-criado`);
}

/** Atualização rápida apenas da quilometragem atual (campo do cabeçalho do veículo). */
export async function updateVehicleKm(vehicleId: string, formData: FormData): Promise<VehicleFormState> {
  const user = await requireUser();
  const parsed = parseVehicle({
    name: "quilometragem",
    brand: "quilometragem",
    model: "quilometragem",
    year: "",
    current_km: String(formData.get("current_km") ?? ""),
  });
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors };

  const supabase = await createClient();
  const { error, data } = await supabase
    .from("vehicles")
    .update({ current_km: parsed.data.current_km })
    .eq("id", vehicleId)
    .eq("user_id", user.id)
    .select("id");
  if (error) return { error: dbErrorMessage(error) };
  if (data.length === 0) return { error: "Veículo não encontrado." };

  revalidatePath("/", "layout");
  return { ok: true };
}

export interface DeleteState {
  error?: string;
}

/** Exclui o veículo e, em cascata, todo o histórico de manutenções. */
export async function deleteVehicle(vehicleId: string): Promise<DeleteState> {
  const user = await requireUser();
  const supabase = await createClient();
  const { error, data } = await supabase
    .from("vehicles")
    .delete()
    .eq("id", vehicleId)
    .eq("user_id", user.id)
    .select("id");
  if (error) return { error: dbErrorMessage(error) };
  if (data.length === 0) return { error: "Veículo não encontrado." };

  revalidatePath("/", "layout");
  redirect("/veiculos?ok=veiculo-excluido");
}
