-- 007_rls_policies.sql
-- Enforces strict Row Level Security and least-privilege role grants across all tables.

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT ON public.manufacturers, public.vehicles TO anon, authenticated;
GRANT ALL ON public.manufacturers, public.vehicles TO service_role;

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.wishlists TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_comparisons TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_comparison_vehicles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_preferences TO authenticated;
GRANT ALL ON public.profiles, public.wishlists, public.saved_comparisons, public.saved_comparison_vehicles, public.user_preferences TO service_role;

ALTER TABLE public.manufacturers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_comparisons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_comparison_vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

-- Public read-only access for manufacturers and active catalog vehicles
DROP POLICY IF EXISTS "Public can read manufacturers" ON public.manufacturers;
CREATE POLICY "Public can read manufacturers"
  ON public.manufacturers
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public can read active vehicles" ON public.vehicles;
CREATE POLICY "Public can read active vehicles"
  ON public.vehicles
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

-- Profiles: strict owner-only read, insert, update
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Wishlists: strict owner-only select, insert, delete
DROP POLICY IF EXISTS "Users can view own wishlist" ON public.wishlists;
CREATE POLICY "Users can view own wishlist"
  ON public.wishlists
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can add to own wishlist" ON public.wishlists;
CREATE POLICY "Users can add to own wishlist"
  ON public.wishlists
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete from own wishlist" ON public.wishlists;
CREATE POLICY "Users can delete from own wishlist"
  ON public.wishlists
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Saved comparisons: strict owner-only CRUD
DROP POLICY IF EXISTS "Users can view own saved comparisons" ON public.saved_comparisons;
CREATE POLICY "Users can view own saved comparisons"
  ON public.saved_comparisons
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own saved comparisons" ON public.saved_comparisons;
CREATE POLICY "Users can create own saved comparisons"
  ON public.saved_comparisons
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own saved comparisons" ON public.saved_comparisons;
CREATE POLICY "Users can update own saved comparisons"
  ON public.saved_comparisons
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own saved comparisons" ON public.saved_comparisons;
CREATE POLICY "Users can delete own saved comparisons"
  ON public.saved_comparisons
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Saved comparison vehicles: gated by parent saved_comparisons ownership
DROP POLICY IF EXISTS "Users can view own comparison vehicles" ON public.saved_comparison_vehicles;
CREATE POLICY "Users can view own comparison vehicles"
  ON public.saved_comparison_vehicles
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.saved_comparisons sc
      WHERE sc.id = comparison_id AND sc.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can insert own comparison vehicles" ON public.saved_comparison_vehicles;
CREATE POLICY "Users can insert own comparison vehicles"
  ON public.saved_comparison_vehicles
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.saved_comparisons sc
      WHERE sc.id = comparison_id AND sc.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can update own comparison vehicles" ON public.saved_comparison_vehicles;
CREATE POLICY "Users can update own comparison vehicles"
  ON public.saved_comparison_vehicles
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.saved_comparisons sc
      WHERE sc.id = comparison_id AND sc.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.saved_comparisons sc
      WHERE sc.id = comparison_id AND sc.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can delete own comparison vehicles" ON public.saved_comparison_vehicles;
CREATE POLICY "Users can delete own comparison vehicles"
  ON public.saved_comparison_vehicles
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.saved_comparisons sc
      WHERE sc.id = comparison_id AND sc.user_id = auth.uid()
    )
  );

-- User preferences: strict owner-only CRUD
DROP POLICY IF EXISTS "Users can view own preferences" ON public.user_preferences;
CREATE POLICY "Users can view own preferences"
  ON public.user_preferences
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own preferences" ON public.user_preferences;
CREATE POLICY "Users can insert own preferences"
  ON public.user_preferences
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own preferences" ON public.user_preferences;
CREATE POLICY "Users can update own preferences"
  ON public.user_preferences
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own preferences" ON public.user_preferences;
CREATE POLICY "Users can delete own preferences"
  ON public.user_preferences
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
