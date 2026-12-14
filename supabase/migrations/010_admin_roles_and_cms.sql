-- 010_admin_roles_and_cms.sql
-- Introduces trusted server-managed ADMIN role authorization, vehicle publication
-- lifecycle (draft | published | archived), and customer marketing email consent.
-- Non-destructive & idempotent; preserves all existing vehicles and customer RLS.

-- 1. Trusted administrator role table (never writable by customers)
CREATE TABLE IF NOT EXISTS public.admin_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  granted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

DROP TRIGGER IF EXISTS trg_admin_roles_updated_at ON public.admin_roles;
CREATE TRIGGER trg_admin_roles_updated_at
  BEFORE UPDATE ON public.admin_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_admin_roles_user_active
  ON public.admin_roles (user_id, is_active);

-- 2. Trusted helper for SQL RLS checks (SECURITY DEFINER avoids recursion)
CREATE OR REPLACE FUNCTION public.is_admin(check_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public, auth
AS $$
DECLARE
  uid UUID := COALESCE(check_user_id, auth.uid());
  has_table_role BOOLEAN := false;
  has_app_role BOOLEAN := false;
BEGIN
  IF uid IS NULL THEN
    RETURN false;
  END IF;

  -- Check dedicated admin_roles table
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_roles ar
    WHERE ar.user_id = uid
      AND ar.role = 'admin'
      AND ar.is_active = true
  ) INTO has_table_role;

  -- Check auth.users app_metadata (server-controlled, never user-editable) and ensure user is not banned
  SELECT EXISTS (
    SELECT 1
    FROM auth.users u
    WHERE u.id = uid
      AND (u.banned_until IS NULL OR u.banned_until <= timezone('utc', now()))
      AND (
        has_table_role = true
        OR COALESCE(u.raw_app_meta_data ->> 'role', '') = 'admin'
      )
  ) INTO has_app_role;

  RETURN has_app_role;
END;
$$;

REVOKE ALL ON public.admin_roles FROM anon;
GRANT SELECT ON public.admin_roles TO authenticated;
GRANT ALL ON public.admin_roles TO service_role;

ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own admin status" ON public.admin_roles;
CREATE POLICY "Users can read own admin status"
  ON public.admin_roles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 3. Vehicle CMS publication workflow columns (preserve all existing 32 seeded vehicles as 'published')
ALTER TABLE public.vehicles
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'published'
    CHECK (status IN ('draft', 'published', 'archived'));

ALTER TABLE public.vehicles
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;

ALTER TABLE public.vehicles
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

UPDATE public.vehicles
SET
  status = CASE WHEN is_active THEN 'published' ELSE 'archived' END,
  published_at = CASE WHEN is_active AND published_at IS NULL THEN created_at ELSE published_at END
WHERE status IS NULL OR (is_active = true AND published_at IS NULL);

CREATE INDEX IF NOT EXISTS idx_vehicles_status_active
  ON public.vehicles (status, is_active, vehicle_type);

-- Update public SELECT RLS policy on vehicles to require both is_active = true AND status = 'published'
DROP POLICY IF EXISTS "Public can read active vehicles" ON public.vehicles;
CREATE POLICY "Public can read active vehicles"
  ON public.vehicles
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true AND status = 'published');

-- Allow verified admins read access across draft/published/archived catalog items
DROP POLICY IF EXISTS "Admins can read all vehicles" ON public.vehicles;
CREATE POLICY "Admins can read all vehicles"
  ON public.vehicles
  FOR SELECT
  TO authenticated
  USING (public.is_admin(auth.uid()));

-- 4. Marketing email consent & unsubscribe token on user_preferences (defaults strictly opted-out)
ALTER TABLE public.user_preferences
  ADD COLUMN IF NOT EXISTS marketing_opt_in BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.user_preferences
  ADD COLUMN IF NOT EXISTS communication_topics TEXT[] NOT NULL DEFAULT '{}';

ALTER TABLE public.user_preferences
  ADD COLUMN IF NOT EXISTS unsubscribe_token UUID NOT NULL DEFAULT gen_random_uuid();

ALTER TABLE public.user_preferences
  ADD COLUMN IF NOT EXISTS unsubscribed_at TIMESTAMPTZ;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'uq_user_preferences_unsubscribe_token'
  ) THEN
    ALTER TABLE public.user_preferences
      ADD CONSTRAINT uq_user_preferences_unsubscribe_token UNIQUE (unsubscribe_token);
  END IF;
END $$;
