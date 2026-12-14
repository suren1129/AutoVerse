-- 006_user_preferences.sql
-- User automotive preferences for personalized discovery and AI Advisor sessions.

CREATE TABLE IF NOT EXISTS public.user_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  preferred_vehicle_type TEXT CHECK (preferred_vehicle_type IS NULL OR preferred_vehicle_type IN ('car', 'bike', 'any')),
  preferred_fuel_types TEXT[] NOT NULL DEFAULT '{}',
  budget_min BIGINT CHECK (budget_min IS NULL OR budget_min >= 0),
  budget_max BIGINT CHECK (budget_max IS NULL OR budget_max >= 0),
  preferred_usage TEXT,
  preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT chk_user_preferences_budget CHECK (
    budget_min IS NULL OR budget_max IS NULL OR budget_min <= budget_max
  )
);

DROP TRIGGER IF EXISTS trg_user_preferences_updated_at ON public.user_preferences;
CREATE TRIGGER trg_user_preferences_updated_at
  BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
