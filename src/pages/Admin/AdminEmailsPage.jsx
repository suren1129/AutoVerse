import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Mail,
  Send,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import {
  fetchAdminEmailConfig,
  previewAdminEmail,
  sendAdminEmail,
} from '@/services/api/adminApi';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function AdminEmailsPage() {
  useDocumentTitle('Email Center · Admin', { noindex: true });

  const [config, setConfig] = useState(null);
  const [loadingConfig, setLoadingConfig] = useState(true);

  const [templateKey, setTemplateKey] = useState('new_vehicle');
  const [campaignType, setCampaignType] = useState('marketing');
  const [audienceType, setAudienceType] = useState('opted_in_all');
  const [topic, setTopic] = useState('new_vehicles');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [headline, setHeadline] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaPath, setCtaPath] = useState('/cars');

  const [previewHtml, setPreviewHtml] = useState('');
  const [eligibleCount, setEligibleCount] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [error, setError] = useState('');
  const [sendResult, setSendResult] = useState(null);

  const applyTemplateDefaults = (tpl) => {
    if (!tpl) return;
    setTemplateKey(tpl.key);
    setCampaignType(tpl.defaultCampaignType || 'marketing');
    setSubject(tpl.defaultSubject || '');
    setHeadline(tpl.defaultHeadline || '');
    setBodyText(tpl.defaultBody || '');
    setCtaLabel(tpl.defaultCtaLabel || '');
    setCtaPath(tpl.defaultCtaPath || '/cars');
    if (tpl.defaultCampaignType === 'transactional') {
      setAudienceType('individual');
    } else if (audienceType === 'individual') {
      setAudienceType('opted_in_all');
    }
    setPreviewHtml('');
    setEligibleCount(null);
  };

  useEffect(() => {
    fetchAdminEmailConfig()
      .then((res) => {
        setConfig(res);
        const first =
          res.templates?.find((t) => t.key === 'new_vehicle') ||
          res.templates?.[0];
        if (first) applyTemplateDefaults(first);
      })
      .catch((err) => setError(err?.message || 'Unable to load email config.'))
      .finally(() => setLoadingConfig(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const buildPayload = () => ({
    subject,
    templateKey,
    campaignType,
    audienceType,
    headline,
    bodyText,
    ctaLabel,
    ctaPath,
    topic: audienceType === 'topic_subscribers' ? topic : '',
    recipientEmail: audienceType === 'individual' ? recipientEmail : '',
    idempotencyKey,
  });

  const handlePreview = async () => {
    setError('');
    setPreviewLoading(true);
    try {
      const res = await previewAdminEmail(buildPayload());
      setPreviewHtml(res.html || '');
      setEligibleCount(res.eligibleRecipientCount ?? 0);
    } catch (err) {
      setError(err?.message || 'Unable to render preview.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleSendConfirmed = async () => {
    if (sending) return;
    setSending(true);
    setError('');
    setSendResult(null);
    try {
      const res = await sendAdminEmail(buildPayload());
      setSendResult(res.campaign);
      setIdempotencyKey(crypto.randomUUID());
      setConfirmOpen(false);
    } catch (err) {
      setError(err?.message || 'Email delivery failed.');
      setConfirmOpen(false);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--av-accent-ice)] mb-1.5">
            Resend Transactional &amp; Opted-In Campaigns
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white">
            Email Communication Center
          </h1>
        </div>

        <Link
          to="/admin/emails/history"
          className="font-mono text-xs text-[var(--av-accent-ice)] hover:underline"
        >
          View Campaign History →
        </Link>
      </div>

      {!loadingConfig && config && !config.resendConfigured && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[var(--av-radius-sm)] border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-200"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-medium">RESEND_API_KEY Not Configured</p>
            <p className="mt-1 opacity-90">
              You can compose and preview templates safely right now. To send live emails, configure <code>RESEND_API_KEY</code> and a verified <code>RESEND_FROM_EMAIL</code> inside <code>server/.env</code>.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-[var(--av-radius-sm)] border border-[rgba(239,68,68,0.38)] bg-[rgba(239,68,68,0.08)] px-4 py-3 text-xs text-[#fecaca]">
          {error}
        </div>
      )}

      {sendResult && (
        <div role="status" className="flex items-start gap-2.5 rounded-[var(--av-radius-sm)] border border-[rgba(16,185,129,0.35)] bg-[rgba(16,185,129,0.09)] p-4 text-xs text-[#6ee7b7]">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-medium">
              Campaign processed ({sendResult.status}): {sendResult.sent_count} sent, {sendResult.failed_count} failed.
            </p>
            {sendResult.provider_message_ids?.length > 0 && (
              <p className="mt-1 font-mono text-[11px] opacity-90">
                Provider Message IDs: {sendResult.provider_message_ids.join(', ')}
              </p>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Composer */}
        <div className="xl:col-span-6 av-surface-panel p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--av-border-subtle)]">
            <span className="text-xs text-[var(--av-text-secondary)]">
              Sender: <strong className="text-white">{config?.fromEmail || 'Not configured'}</strong>
            </span>
            <Badge tone={config?.optedInCount > 0 ? 'success' : 'neutral'}>
              {config?.optedInCount ?? 0} Opted-In Subscribers
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="email-tpl" className="block text-xs font-medium text-white mb-1.5">
                Template
              </label>
              <select
                id="email-tpl"
                value={templateKey}
                onChange={(e) => {
                  const chosen = config?.templates?.find((t) => t.key === e.target.value);
                  if (chosen) applyTemplateDefaults(chosen);
                }}
                className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-xs text-white border border-[var(--av-border-default)]"
              >
                {(config?.templates ?? []).map((tpl) => (
                  <option key={tpl.key} value={tpl.key}>
                    {tpl.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="email-audience" className="block text-xs font-medium text-white mb-1.5">
                Recipient Audience
              </label>
              <select
                id="email-audience"
                value={audienceType}
                onChange={(e) => {
                  const nextAud = e.target.value;
                  setAudienceType(nextAud);
                  if (nextAud !== 'individual') {
                    setCampaignType('marketing');
                  }
                }}
                className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-xs text-white border border-[var(--av-border-default)]"
              >
                <option value="opted_in_all">All Opted-In Users (Marketing Consent)</option>
                <option value="topic_subscribers">Opted-In Topic Subscribers</option>
                <option value="individual">Individual User</option>
              </select>
            </div>
          </div>

          {audienceType === 'topic_subscribers' && (
            <div>
              <label htmlFor="email-topic" className="block text-xs font-medium text-white mb-1.5">
                Topic Preference Filter
              </label>
              <select
                id="email-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-xs text-white border border-[var(--av-border-default)]"
              >
                <option value="new_vehicles">New Vehicle Launches</option>
                <option value="new_features">New Features &amp; Tools</option>
                <option value="platform_updates">General Platform Updates</option>
              </select>
            </div>
          )}

          {audienceType === 'individual' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="email-recipient" className="block text-xs font-medium text-white mb-1.5">
                  Recipient Email
                </label>
                <input
                  id="email-recipient"
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="user@example.com"
                  className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-xs text-white border border-[var(--av-border-default)]"
                />
              </div>
              <div>
                <label htmlFor="email-camp-type" className="block text-xs font-medium text-white mb-1.5">
                  Classification
                </label>
                <select
                  id="email-camp-type"
                  value={campaignType}
                  onChange={(e) => setCampaignType(e.target.value)}
                  className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-xs text-white border border-[var(--av-border-default)]"
                >
                  <option value="transactional">Transactional Notification</option>
                  <option value="marketing">Marketing (Requires Opt-In)</option>
                </select>
              </div>
            </div>
          )}

          <div>
            <label htmlFor="email-subject" className="block text-xs font-medium text-white mb-1.5">
              Subject *
            </label>
            <input
              id="email-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
            />
          </div>

          <div>
            <label htmlFor="email-headline" className="block text-xs font-medium text-white mb-1.5">
              Banner Headline
            </label>
            <input
              id="email-headline"
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-sm text-white border border-[var(--av-border-default)]"
            />
          </div>

          <div>
            <label htmlFor="email-body" className="block text-xs font-medium text-white mb-1.5">
              Message Content *
            </label>
            <textarea
              id="email-body"
              rows={5}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              className="w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] p-3 text-sm text-white border border-[var(--av-border-default)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="email-cta-label" className="block text-xs font-medium text-white mb-1.5">
                Button Label
              </label>
              <input
                id="email-cta-label"
                type="text"
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
                className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 text-xs text-white border border-[var(--av-border-default)]"
              />
            </div>
            <div>
              <label htmlFor="email-cta-path" className="block text-xs font-medium text-white mb-1.5">
                Button Destination Path
              </label>
              <input
                id="email-cta-path"
                type="text"
                value={ctaPath}
                onChange={(e) => setCtaPath(e.target.value)}
                placeholder="/cars"
                className="h-10 w-full rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] px-3 font-mono text-xs text-white border border-[var(--av-border-default)]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={previewLoading}
              onClick={handlePreview}
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              <span>{previewLoading ? 'Generating...' : 'Preview & Check Recipients'}</span>
            </Button>

            <Button
              type="button"
              variant="primary"
              disabled={!config?.resendConfigured || sending}
              onClick={async () => {
                if (!previewHtml) {
                  await handlePreview();
                }
                setConfirmOpen(true);
              }}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>Send via Resend</span>
            </Button>
          </div>
        </div>

        {/* Live HTML Preview */}
        <div className="xl:col-span-6 av-surface-panel p-6 flex flex-col space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
              <Mail className="h-4 w-4 text-[var(--av-accent-blue-bright)]" aria-hidden="true" />
              <span>Live Email Preview</span>
            </h2>
            {eligibleCount !== null && (
              <Badge tone={eligibleCount > 0 ? 'success' : 'neutral'}>
                {eligibleCount} Eligible Recipient{eligibleCount === 1 ? '' : 's'}
              </Badge>
            )}
          </div>

          {previewHtml ? (
            <iframe
              title="Email preview"
              sandbox=""
              srcDoc={previewHtml}
              className="w-full flex-1 min-h-[480px] rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[#06070a]"
            />
          ) : (
            <div className="flex-1 min-h-[400px] flex items-center justify-center rounded-[var(--av-radius-sm)] border border-dashed border-[var(--av-border-default)] p-8 text-center text-xs text-[var(--av-text-muted)]">
              Click &ldquo;Preview &amp; Check Recipients&rdquo; to inspect the AutoVerse HTML template and verify eligible opted-in recipient counts before sending.
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmOpen}
        title="Confirm Email Campaign Send?"
        description={`Send "${subject}" (${campaignType}) to ${
          eligibleCount ?? 0
        } eligible recipient(s) through Resend? Marketing sends automatically exclude non-consenting and unsubscribed accounts.`}
        confirmLabel="Confirm & Send"
        tone="primary"
        loading={sending}
        onConfirm={handleSendConfirmed}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

export default AdminEmailsPage;
