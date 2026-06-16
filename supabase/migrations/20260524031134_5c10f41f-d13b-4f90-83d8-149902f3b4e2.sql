alter table public.msme_dots add column if not exists craft text;
alter table public.msme_dots add column if not exists craft_raw text;
alter table public.msme_dots add column if not exists cluster text;
alter table public.msme_dots add column if not exists verified text default 'Unverified';
alter table public.msme_dots add column if not exists scheme_linked text;
alter table public.msme_dots add column if not exists bulk_order text;
alter table public.msme_dots add column if not exists scale text;

alter table public.provider_dots add column if not exists provider_type text;
alter table public.provider_dots add column if not exists services text;
alter table public.provider_dots add column if not exists coverage_area text;