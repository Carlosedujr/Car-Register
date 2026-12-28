/** Formato das linhas de `public.vehicles` e `public.maintenances` (ver supabase/migrations). */

export interface Vehicle {
  id: string;
  user_id: string;
  name: string;
  brand: string;
  model: string;
  year: number | null;
  current_km: number | null;
  created_at: string;
  updated_at: string;
}

export interface Maintenance {
  id: string;
  vehicle_id: string;
  service: string;
  /** Data da manutenção no formato AAAA-MM-DD. */
  performed_on: string;
  km: number;
  interval_months: number | null;
  interval_km: number | null;
  cost: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
