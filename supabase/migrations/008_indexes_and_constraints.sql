-- 008_indexes_and_constraints.sql
-- Indexes for frequent catalog queries and user-owned lookups.

CREATE INDEX IF NOT EXISTS idx_manufacturers_slug
  ON public.manufacturers (slug);

CREATE INDEX IF NOT EXISTS idx_vehicles_slug
  ON public.vehicles (slug);

CREATE INDEX IF NOT EXISTS idx_vehicles_manufacturer_id
  ON public.vehicles (manufacturer_id);

CREATE INDEX IF NOT EXISTS idx_vehicles_type_active
  ON public.vehicles (vehicle_type, is_active);

CREATE INDEX IF NOT EXISTS idx_vehicles_category
  ON public.vehicles (category);

CREATE INDEX IF NOT EXISTS idx_vehicles_fuel_type
  ON public.vehicles (fuel_type);

CREATE INDEX IF NOT EXISTS idx_vehicles_starting_price
  ON public.vehicles (starting_price);

CREATE INDEX IF NOT EXISTS idx_vehicles_keywords_gin
  ON public.vehicles USING GIN (keywords);

CREATE INDEX IF NOT EXISTS idx_wishlists_user_created
  ON public.wishlists (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_saved_comparisons_user_updated
  ON public.saved_comparisons (user_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_saved_comparison_vehicles_comp_pos
  ON public.saved_comparison_vehicles (comparison_id, position);
