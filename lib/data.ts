import type { Maintenance, Vehicle } from "./types";

import { createClient } from "./supabase/server";

/** Consultas ao banco. Todas rodam com a sessão do usuário → o RLS garante que ele só vê os próprios dados. */

export async function listVehicles(userId: string): Promise<Vehicle[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vehicles")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data;
}

export async function getVehicle(userId: string, vehicleId: string): Promise<Vehicle | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vehicles")
    .select("*")
    .eq("id", vehicleId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** Histórico de todos os veículos informados, do mais recente para o mais antigo. */
export async function listMaintenances(vehicleIds: string[]): Promise<Maintenance[]> {
  if (vehicleIds.length === 0) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("maintenances")
    .select("*")
    .in("vehicle_id", vehicleIds)
    .order("performed_on", { ascending: false })
    .order("km", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function getMaintenance(userId: string, vehicleId: string, recordId: string): Promise<Maintenance | null> {
  const vehicle = await getVehicle(userId, vehicleId);
  if (!vehicle) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("maintenances")
    .select("*")
    .eq("id", recordId)
    .eq("vehicle_id", vehicleId)
    .maybeSingle();
  if (error) throw error;
  return data;
}
