-- ============================================================================
-- Car Register · esquema inicial do banco de dados
-- ----------------------------------------------------------------------------
-- Como aplicar (uma das opções):
--   1) Painel do Supabase → SQL Editor → colar este arquivo → Run
--   2) Supabase CLI:  supabase db push
--
-- O script é idempotente: pode ser executado mais de uma vez com segurança.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------------

create table if not exists public.vehicles (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  name        text not null,
  brand       text not null,
  model       text not null,
  year        integer,
  current_km  integer,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint vehicles_name_length  check (char_length(btrim(name))  between 1 and 60),
  constraint vehicles_brand_length check (char_length(btrim(brand)) between 1 and 60),
  constraint vehicles_model_length check (char_length(btrim(model)) between 1 and 60),
  constraint vehicles_year_range   check (year is null or year between 1900 and 2100),
  constraint vehicles_km_nonneg    check (current_km is null or current_km >= 0)
);

create table if not exists public.maintenances (
  id              uuid primary key default gen_random_uuid(),
  vehicle_id      uuid not null references public.vehicles (id) on delete cascade,
  service         text not null,
  performed_on    date not null,
  km              integer not null,
  interval_months integer,
  interval_km     integer,
  cost            numeric(12, 2),
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),

  constraint maintenances_service_length check (char_length(btrim(service)) between 1 and 80),
  constraint maintenances_km_nonneg       check (km >= 0),
  constraint maintenances_months_positive check (interval_months is null or interval_months > 0),
  constraint maintenances_interval_km_pos check (interval_km is null or interval_km > 0),
  constraint maintenances_cost_nonneg     check (cost is null or cost >= 0),
  constraint maintenances_notes_length    check (notes is null or char_length(notes) <= 2000),

  -- Pelo menos uma dimensão de intervalo é obrigatória para calcular o próximo prazo.
  constraint maintenances_interval_required
    check (interval_months is not null or interval_km is not null)
);

comment on table public.vehicles is
  'Veículos cadastrados por cada usuário (dono = user_id).';
comment on table public.maintenances is
  'Histórico de manutenções de cada veículo. O próximo prazo é calculado a partir de performed_on + interval_months e km + interval_km.';

-- ---------------------------------------------------------------------------
-- Índices
-- ---------------------------------------------------------------------------

create index if not exists vehicles_user_id_idx
  on public.vehicles (user_id);

create index if not exists maintenances_vehicle_id_idx
  on public.maintenances (vehicle_id, performed_on desc);

-- ---------------------------------------------------------------------------
-- Funções e triggers auxiliares
-- ---------------------------------------------------------------------------

-- Mantém updated_at atualizado a cada edição.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists vehicles_set_updated_at on public.vehicles;
create trigger vehicles_set_updated_at
  before update on public.vehicles
  for each row execute function public.set_updated_at();

drop trigger if exists maintenances_set_updated_at on public.maintenances;
create trigger maintenances_set_updated_at
  before update on public.maintenances
  for each row execute function public.set_updated_at();

-- Ao registrar uma manutenção, a quilometragem atual do veículo passa a ser
-- pelo menos a quilometragem da manutenção (nunca diminui automaticamente;
-- o usuário pode ajustá-la manualmente a qualquer momento).
create or replace function public.sync_vehicle_current_km()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.vehicles
     set current_km = new.km
   where id = new.vehicle_id
     and (current_km is null or current_km < new.km);

  return new;
end;
$$;

drop trigger if exists maintenances_sync_vehicle_km on public.maintenances;
create trigger maintenances_sync_vehicle_km
  after insert or update of km, vehicle_id on public.maintenances
  for each row execute function public.sync_vehicle_current_km();

-- ---------------------------------------------------------------------------
-- Row Level Security: cada usuário lê e grava somente os próprios dados.
-- anon (visitante não autenticado) não recebe nenhuma política → sem acesso.
-- ---------------------------------------------------------------------------

alter table public.vehicles      enable row level security;
alter table public.maintenances  enable row level security;

drop policy if exists vehicles_owner_select on public.vehicles;
create policy vehicles_owner_select on public.vehicles
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists vehicles_owner_insert on public.vehicles;
create policy vehicles_owner_insert on public.vehicles
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists vehicles_owner_update on public.vehicles;
create policy vehicles_owner_update on public.vehicles
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists vehicles_owner_delete on public.vehicles;
create policy vehicles_owner_delete on public.vehicles
  for delete to authenticated
  using (auth.uid() = user_id);

drop policy if exists maintenances_owner_select on public.maintenances;
create policy maintenances_owner_select on public.maintenances
  for select to authenticated
  using (exists (
    select 1 from public.vehicles v
    where v.id = vehicle_id and v.user_id = auth.uid()
  ));

drop policy if exists maintenances_owner_insert on public.maintenances;
create policy maintenances_owner_insert on public.maintenances
  for insert to authenticated
  with check (exists (
    select 1 from public.vehicles v
    where v.id = vehicle_id and v.user_id = auth.uid()
  ));

drop policy if exists maintenances_owner_update on public.maintenances;
create policy maintenances_owner_update on public.maintenances
  for update to authenticated
  using (exists (
    select 1 from public.vehicles v
    where v.id = vehicle_id and v.user_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.vehicles v
    where v.id = vehicle_id and v.user_id = auth.uid()
  ));

drop policy if exists maintenances_owner_delete on public.maintenances;
create policy maintenances_owner_delete on public.maintenances
  for delete to authenticated
  using (exists (
    select 1 from public.vehicles v
    where v.id = vehicle_id and v.user_id = auth.uid()
  ));
