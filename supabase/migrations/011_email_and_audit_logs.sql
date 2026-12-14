-- 011_email_and_audit_logs.sql
-- Administrative audit trail and transactional/marketing email campaign history.
-- Never stores passwords or auth tokens. Strictly restricted to server & verified admins.

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  entity_label TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created_at
  ON public.admin_audit_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_action_entity
  ON public.admin_audit_logs (action, entity_type);

CREATE TABLE IF NOT EXISTS public.admin_email_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  sender_email TEXT NOT NULL,
  sender_identity TEXT NOT NULL,
  subject TEXT NOT NULL,
  template_key TEXT NOT NULL,
  campaign_type TEXT NOT NULL CHECK (campaign_type IN ('transactional', 'marketing')),
  body_html TEXT NOT NULL,
  audience_type TEXT NOT NULL,
  audience_filter JSONB NOT NULL DEFAULT '{}'::jsonb,
  recipient_count INTEGER NOT NULL DEFAULT 0,
  sent_count INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0,
  provider TEXT NOT NULL DEFAULT 'resend',
  provider_message_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  provider_responses JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'partial', 'failed')),
  idempotency_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  sent_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_admin_email_campaigns_created_at
  ON public.admin_email_campaigns (created_at DESC);

REVOKE ALL ON public.admin_audit_logs, public.admin_email_campaigns FROM anon;
GRANT SELECT ON public.admin_audit_logs, public.admin_email_campaigns TO authenticated;
GRANT ALL ON public.admin_audit_logs, public.admin_email_campaigns TO service_role;

ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_email_campaigns ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view audit logs" ON public.admin_audit_logs;
CREATE POLICY "Admins can view audit logs"
  ON public.admin_audit_logs
  FOR SELECT
  TO authenticated
  USING (public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can view email campaigns" ON public.admin_email_campaigns;
CREATE POLICY "Admins can view email campaigns"
  ON public.admin_email_campaigns
  FOR SELECT
  TO authenticated
  USING (public.is_admin(auth.uid()));
