-- 009_table_grants.sql
-- Explicit least-privilege PostgreSQL role grants for PostgREST / Supabase API access.
-- RLS policies in 007_rls_policies.sql continue to enforce row-level isolation.

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Public catalog: read-only for anon & authenticated; full access for server-only service_role
GRANT SELECT ON public.manufacturers, public.vehicles TO anon, authenticated;
GRANT ALL ON public.manufacturers, public.vehicles TO service_role;

-- User-owned tables: no access for anon; authenticated users gated by auth.uid() RLS policies
REVOKE ALL ON public.profiles, public.wishlists, public.saved_comparisons, public.saved_comparison_vehicles, public.user_preferences FROM anon;

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.wishlists TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_comparisons TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_comparison_vehicles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_preferences TO authenticated;

GRANT ALL ON public.profiles, public.wishlists, public.saved_comparisons, public.saved_comparison_vehicles, public.user_preferences TO service_role;
