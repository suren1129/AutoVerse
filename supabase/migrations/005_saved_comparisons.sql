-- 005_saved_comparisons.sql
-- Relational saved comparisons with normalized ordered slots (max 3, same category).

CREATE TABLE IF NOT EXISTS public.saved_comparisons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0 AND char_length(name) <= 120),
  vehicle_type TEXT NOT NULL CHECK (vehicle_type IN ('car', 'bike')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

DROP TRIGGER IF EXISTS trg_saved_comparisons_updated_at ON public.saved_comparisons;
CREATE TRIGGER trg_saved_comparisons_updated_at
  BEFORE UPDATE ON public.saved_comparisons
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.saved_comparison_vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  comparison_id UUID NOT NULL REFERENCES public.saved_comparisons(id) ON DELETE CASCADE,
  vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  position SMALLINT NOT NULL CHECK (position >= 0 AND position <= 2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT uq_comparison_vehicle UNIQUE (comparison_id, vehicle_id),
  CONSTRAINT uq_comparison_position UNIQUE (comparison_id, position)
);

CREATE OR REPLACE FUNCTION public.enforce_comparison_vehicle_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  parent_type TEXT;
  target_type TEXT;
  existing_count INTEGER;
BEGIN
  SELECT vehicle_type INTO parent_type
  FROM public.saved_comparisons
  WHERE id = NEW.comparison_id;

  IF parent_type IS NULL THEN
    RAISE EXCEPTION 'Parent saved comparison does not exist.';
  END IF;

  SELECT vehicle_type INTO target_type
  FROM public.vehicles
  WHERE id = NEW.vehicle_id AND is_active = true;

  IF target_type IS NULL THEN
    RAISE EXCEPTION 'Referenced vehicle does not exist or is inactive.';
  END IF;

  IF target_type <> parent_type THEN
    RAISE EXCEPTION 'Cannot mix cars and motorcycles in one saved comparison.';
  END IF;

  IF TG_OP = 'INSERT' THEN
    SELECT COUNT(*) INTO existing_count
    FROM public.saved_comparison_vehicles
    WHERE comparison_id = NEW.comparison_id;

    IF existing_count >= 3 THEN
      RAISE EXCEPTION 'A saved comparison cannot contain more than 3 vehicles.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_comparison_vehicle_integrity ON public.saved_comparison_vehicles;
CREATE TRIGGER trg_enforce_comparison_vehicle_integrity
  BEFORE INSERT OR UPDATE ON public.saved_comparison_vehicles
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_comparison_vehicle_integrity();
