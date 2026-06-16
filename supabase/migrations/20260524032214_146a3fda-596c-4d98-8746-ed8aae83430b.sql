-- Admin user is created via the migrate-admin-email edge function after deployment.
-- Skipping direct auth.users insert to avoid pgcrypto search path issues.
SELECT 1;
