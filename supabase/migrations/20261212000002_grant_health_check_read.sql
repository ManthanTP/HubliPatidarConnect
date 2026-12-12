-- Phase 0 Fix: Explicit schema and table privileges for API roles on health_check
-- Keeps existing RLS policy (health_check_public_read) intact.

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON TABLE public.health_check TO anon, authenticated;
