-- 002_vehicle_catalog.sql
-- Creates manufacturers and vehicles tables for cars and motorcycles.

CREATE TABLE IF NOT EXISTS public.manufacturers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  country TEXT,
  logo_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

DROP TRIGGER IF EXISTS trg_manufacturers_updated_at ON public.manufacturers;
CREATE TRIGGER trg_manufacturers_updated_at
  BEFORE UPDATE ON public.manufacturers
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id TEXT UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  manufacturer_id UUID NOT NULL REFERENCES public.manufacturers(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  model TEXT,
  vehicle_type TEXT NOT NULL CHECK (vehicle_type IN ('car', 'bike')),
  category TEXT NOT NULL,
  variant TEXT,
  fuel_type TEXT NOT NULL,
  fuel_options TEXT[] NOT NULL DEFAULT '{}',
  transmission TEXT,
  transmission_options TEXT[] NOT NULL DEFAULT '{}',
  seating_capacity SMALLINT CHECK (seating_capacity IS NULL OR (seating_capacity > 0 AND seating_capacity <= 12)),
  displacement_cc NUMERIC(7, 2) CHECK (displacement_cc IS NULL OR displacement_cc >= 0),
  engine_bracket TEXT,
  starting_price BIGINT NOT NULL CHECK (starting_price >= 0),
  image_url TEXT,
  gallery JSONB NOT NULL DEFAULT '[]'::jsonb,
  specifications JSONB NOT NULL DEFAULT '{}'::jsonb,
  description TEXT,
  keywords TEXT[] NOT NULL DEFAULT '{}',
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_new BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_demo_data BOOLEAN NOT NULL DEFAULT true,
  source_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

DROP TRIGGER IF EXISTS trg_vehicles_updated_at ON public.vehicles;
CREATE TRIGGER trg_vehicles_updated_at
  BEFORE UPDATE ON public.vehicles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
