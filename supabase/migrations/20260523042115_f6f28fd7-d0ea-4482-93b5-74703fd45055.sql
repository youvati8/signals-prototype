-- provider_dots: allow anon read (dots must be visible to all logged-in and guest users)
drop policy if exists "Authenticated read provider_dots" on provider_dots;

create policy "Public read provider_dots"
  on provider_dots for select
  to anon, authenticated
  using (true);

-- app_settings: allow anon read (needed for chat_flow_enabled check on page load)
drop policy if exists "Authenticated read app_settings" on app_settings;

create policy "Public read app_settings"
  on app_settings for select
  to anon, authenticated
  using (true);