-- ─────────────────────────────────────────────────────────────
-- Fix RLS policies for Brown Dots Ladakh
-- Drops all permissive Yellow Dots era policies and replaces
-- with proper authenticated-only policies
-- ─────────────────────────────────────────────────────────────

-- ── Drop all existing policies on affected tables ────────────

-- student_dots (Yellow Dots legacy)
drop policy if exists "Public read" on student_dots;
drop policy if exists "Service role insert" on student_dots;
drop policy if exists "Public read student_dots" on student_dots;
drop policy if exists "Service role insert student_dots" on student_dots;

-- centre_dots (Yellow Dots legacy)
drop policy if exists "Public read" on centre_dots;
drop policy if exists "Service role insert" on centre_dots;
drop policy if exists "Public read centre_dots" on centre_dots;
drop policy if exists "Service role insert centre_dots" on centre_dots;

-- msme_dots
drop policy if exists "Public read msme_dots" on msme_dots;
drop policy if exists "Service role insert msme_dots" on msme_dots;
drop policy if exists "Service role update msme_dots" on msme_dots;

-- provider_dots
drop policy if exists "Public read provider_dots" on provider_dots;
drop policy if exists "Service role insert provider_dots" on provider_dots;
drop policy if exists "Service role update provider_dots" on provider_dots;

-- connections
drop policy if exists "Public access connections" on connections;
drop policy if exists "Public access" on connections;

-- sheet_configs
drop policy if exists "Service role sheet_configs" on sheet_configs;
drop policy if exists "Service role only" on sheet_configs;

-- contact_views
drop policy if exists "Public access contact_views" on contact_views;

-- filter_usage_logs
drop policy if exists "Public access filter_usage_logs" on filter_usage_logs;

-- app_settings
drop policy if exists "Public read app_settings" on app_settings;

-- ── provider_dots: authenticated read, service role write ────

alter table provider_dots enable row level security;

create policy "Authenticated read provider_dots"
  on provider_dots for select
  to authenticated
  using (true);

create policy "Service role write provider_dots"
  on provider_dots for all
  to service_role
  using (true)
  with check (true);

-- ── msme_dots: authenticated read, service role write ────────

alter table msme_dots enable row level security;

create policy "Authenticated read msme_dots"
  on msme_dots for select
  to authenticated
  using (true);

create policy "Service role write msme_dots"
  on msme_dots for all
  to service_role
  using (true)
  with check (true);

-- ── connections: authenticated full access ───────────────────

alter table connections enable row level security;

create policy "Authenticated access connections"
  on connections for all
  to authenticated
  using (true)
  with check (true);

-- ── sheet_configs: service role only ────────────────────────

alter table sheet_configs enable row level security;

create policy "Service role only sheet_configs"
  on sheet_configs for all
  to service_role
  using (true)
  with check (true);

-- ── contact_views: authenticated insert, service role read ──

alter table contact_views enable row level security;

create policy "Authenticated insert contact_views"
  on contact_views for insert
  to authenticated
  with check (true);

create policy "Service role read contact_views"
  on contact_views for select
  to service_role
  using (true);

-- ── filter_usage_logs: authenticated insert, service role read

alter table filter_usage_logs enable row level security;

create policy "Authenticated insert filter_usage_logs"
  on filter_usage_logs for insert
  to authenticated
  with check (true);

create policy "Service role read filter_usage_logs"
  on filter_usage_logs for select
  to service_role
  using (true);

-- ── app_settings: authenticated read, service role write ────

alter table app_settings enable row level security;

create policy "Authenticated read app_settings"
  on app_settings for select
  to authenticated
  using (true);

create policy "Service role write app_settings"
  on app_settings for all
  to service_role
  using (true)
  with check (true);