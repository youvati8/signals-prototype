-- Brown Dots Ladakh — full schema migration

create table if not exists public.msme_dots (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  name text not null,
  area text,
  lat float8 not null default 0,
  lng float8 not null default 0,
  contact text,
  email text,
  unique_id text,
  business_sector text,
  business_type text,
  years_in_business text,
  scheme_need text,
  annual_revenue text,
  location_detail text,
  contact_type text,
  description text,
  verified text default 'Unverified'
);
alter table public.msme_dots enable row level security;
create policy "Public read msme_dots" on public.msme_dots for select using (true);
create policy "Service role insert msme_dots" on public.msme_dots for insert with check (true);
create policy "Service role update msme_dots" on public.msme_dots for update using (true);

create table if not exists public.provider_dots (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  name text not null,
  area text,
  lat float8 not null default 0,
  lng float8 not null default 0,
  contact text,
  email text,
  unique_id text,
  business_sector text,
  business_type text,
  scheme_need text,
  location_detail text,
  contact_type text,
  description text,
  verified text default 'Unverified'
);
alter table public.provider_dots enable row level security;
create policy "Public read provider_dots" on public.provider_dots for select using (true);
create policy "Service role insert provider_dots" on public.provider_dots for insert with check (true);
create policy "Service role update provider_dots" on public.provider_dots for update using (true);

create table if not exists public.connections (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  from_user_id text not null,
  from_persona text not null,
  from_dot_id text,
  from_name text,
  to_user_id text not null,
  to_persona text not null,
  to_dot_id text,
  to_name text,
  status text default 'pending'
);

create table if not exists public.sheet_configs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  sheet_url text not null,
  sheet_id text not null,
  dot_type text not null,
  last_synced_at timestamptz,
  sync_status text,
  sync_error text
);

create table if not exists public.app_settings (
  key text primary key,
  value text,
  updated_at timestamptz default now()
);
insert into public.app_settings (key, value) values ('chat_flow_enabled', 'false') on conflict (key) do nothing;

create table if not exists public.contact_views (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  viewer_id text,
  dot_id text,
  dot_type text
);

create table if not exists public.filter_usage_logs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  user_id text,
  filter_type text,
  filter_value text
);