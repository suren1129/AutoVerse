import { useEffect, useState } from 'react';
import { HardDrive, Mail, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { fetchAdminSettings } from '@/services/api/adminApi';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function AdminSettingsPage() {
  useDocumentTitle('Settings · Admin', { noindex: true });

  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminSettings()
      .then((res) => setSettings(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--av-accent-ice)] mb-1.5">
          System Configuration &amp; Governance
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
          Admin Settings &amp; Readiness
        </h1>
      </div>

      {loading ? (
        <div className="av-surface-panel p-10 animate-pulse h-64" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="av-surface-panel p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[var(--av-accent-blue-bright)]" aria-hidden="true" />
                <span>Authorization Model</span>
              </h2>
              <Badge tone="success">Server Verified</Badge>
            </div>
            <p className="text-xs text-[var(--av-text-secondary)] leading-relaxed">
              Signed in as <strong className="text-white">{settings?.adminUser?.email}</strong>. Role assignment uses trusted server-side Supabase <code>app_metadata</code> and <code>public.admin_roles</code>, never user-editable profile fields.
            </p>
            <div className="rounded-[var(--av-radius-xs)] bg-[var(--av-bg-primary)] border border-[var(--av-border-subtle)] p-3 font-mono text-[11px] text-[var(--av-accent-ice)]">
              npm run admin:grant -- --email admin@example.com
            </div>
          </div>

          <div className="av-surface-panel p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
                <HardDrive className="h-4 w-4 text-[var(--av-accent-blue-bright)]" aria-hidden="true" />
                <span>Supabase Storage</span>
              </h2>
              <Badge tone={settings?.storage?.ready ? 'success' : 'neutral'}>
                {settings?.storage?.ready ? 'Bucket Ready' : 'Pending Bucket'}
              </Badge>
            </div>
            <p className="text-xs text-[var(--av-text-secondary)] leading-relaxed">
              Bucket: <code>{settings?.storage?.bucket || 'vehicle-images'}</code>. Uploads validate MIME types, 5 MB file limits, and binary image signatures on the backend before writing with admin privileges.
            </p>
          </div>

          <div className="md:col-span-2 av-surface-panel p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
                <Mail className="h-4 w-4 text-[var(--av-accent-blue-bright)]" aria-hidden="true" />
                <span>Resend Email Integration</span>
              </h2>
              <Badge tone={settings?.resend?.configured ? 'success' : 'neutral'}>
                {settings?.resend?.configured ? 'API Key Configured' : 'API Key Missing'}
              </Badge>
            </div>
            <p className="text-xs text-[var(--av-text-secondary)] leading-relaxed">
              Sender identity: <code>{settings?.resend?.fromEmail || 'Not configured'}</code>. {settings?.supabaseAuthNote}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminSettingsPage;
