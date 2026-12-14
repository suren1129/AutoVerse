import { recordAuditLog } from './auditService.js';

export const EMAIL_TEMPLATE_DEFINITIONS = [
  {
    key: 'welcome',
    label: 'Welcome to AutoVerse',
    defaultCampaignType: 'transactional',
    eyebrow: 'AUTOVERSE · WELCOME',
    defaultSubject: 'Welcome to your AutoVerse garage',
    defaultHeadline: 'Your Indian automotive intelligence portal is ready.',
    defaultBody:
      'Thank you for joining AutoVerse. Explore our curated cars and motorcycles catalog, compare specifications side by side, estimate real INR on-road costs, and get grounded vehicle guidance from our AI Advisor.',
    defaultCtaLabel: 'Explore Vehicles',
    defaultCtaPath: '/cars',
  },
  {
    key: 'new_vehicle',
    label: 'New Vehicle Announcement',
    defaultCampaignType: 'marketing',
    eyebrow: 'AUTOVERSE · NEW ADDITION',
    defaultSubject: 'New machine added to the AutoVerse catalog',
    defaultHeadline: 'Discover the newest addition to AutoVerse.',
    defaultBody:
      'We have added a newly published model to the AutoVerse catalog with updated specifications, INR starting price, and comparison support.',
    defaultCtaLabel: 'View New Arrivals',
    defaultCtaPath: '/cars',
  },
  {
    key: 'new_feature',
    label: 'New Feature Announcement',
    defaultCampaignType: 'marketing',
    eyebrow: 'AUTOVERSE · PLATFORM RELEASE',
    defaultSubject: 'New intelligence tools now live on AutoVerse',
    defaultHeadline: 'Smarter vehicle research tools are now live.',
    defaultBody:
      'We continue refining AutoVerse to make Indian vehicle discovery and ownership planning clearer—with enhanced filtering, side-by-side comparisons, and interactive INR calculators.',
    defaultCtaLabel: 'Explore Tools',
    defaultCtaPath: '/tools',
  },
  {
    key: 'platform_update',
    label: 'General Platform Update',
    defaultCampaignType: 'marketing',
    eyebrow: 'AUTOVERSE · UPDATE',
    defaultSubject: 'AutoVerse catalog & platform update',
    defaultHeadline: 'Fresh catalog updates across cars & motorcycles.',
    defaultBody:
      'Our team has refreshed vehicle listings, technical highlights, and discovery presets across India’s top car and two-wheeler segments.',
    defaultCtaLabel: 'Open AutoVerse',
    defaultCtaPath: '/cars',
  },
  {
    key: 'account_notification',
    label: 'Account Notification',
    defaultCampaignType: 'transactional',
    eyebrow: 'AUTOVERSE · ACCOUNT NOTICE',
    defaultSubject: 'Important update regarding your AutoVerse account',
    defaultHeadline: 'Account & preference update.',
    defaultBody:
      'We are writing with an important service notification regarding your AutoVerse account. Visit your profile page to review your settings and saved preferences.',
    defaultCtaLabel: 'Review Profile',
    defaultCtaPath: '/profile',
  },
];

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getAppBaseUrl() {
  const configured =
    process.env.PUBLIC_APP_URL?.trim() ||
    process.env.CLIENT_ORIGIN?.split(',')[0]?.trim() ||
    'http://localhost:5173';
  return configured.replace(/\/+$/, '');
}

export function getResendConfig() {
  const apiKey = process.env.RESEND_API_KEY?.trim() || '';
  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() || 'AutoVerse <onboarding@resend.dev>';
  const replyTo = process.env.RESEND_REPLY_TO?.trim() || '';

  return {
    isConfigured: Boolean(apiKey),
    apiKey,
    fromEmail,
    replyTo,
  };
}

/**
 * Renders branded AutoVerse HTML email from validated template key & plain-text message.
 * Includes automatic single-click unsubscribe link for marketing communications.
 */
export function renderEmailHtml({
  templateKey,
  headline,
  bodyText,
  ctaLabel,
  ctaPath,
  campaignType,
  unsubscribeToken = '',
}) {
  const template =
    EMAIL_TEMPLATE_DEFINITIONS.find((t) => t.key === templateKey) ||
    EMAIL_TEMPLATE_DEFINITIONS[3];

  const appBase = getAppBaseUrl();
  const safeHeadline = escapeHtml(headline || template.defaultHeadline);
  const paragraphs = String(bodyText || template.defaultBody)
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map(
      (p) =>
        `<p style="margin:0 0 14px 0;font-size:14px;line-height:1.65;color:#cbd5e1;">${escapeHtml(p).replace(/\n/g, '<br/>')}</p>`
    )
    .join('');

  const resolvedCtaLabel = escapeHtml(ctaLabel || template.defaultCtaLabel);
  const rawCtaPath = String(ctaPath || template.defaultCtaPath || '/cars').trim();
  const safeCtaUrl = rawCtaPath.startsWith('http://') || rawCtaPath.startsWith('https://')
    ? rawCtaPath
    : `${appBase}${rawCtaPath.startsWith('/') ? rawCtaPath : `/${rawCtaPath}`}`;

  const unsubscribeUrl = unsubscribeToken
    ? `${appBase}/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`
    : `${appBase}/profile`;

  const footerNote =
    campaignType === 'marketing'
      ? `You are receiving this email because you opted in to AutoVerse vehicle &amp; platform updates. <a href="${escapeHtml(unsubscribeUrl)}" style="color:#60a5fa;text-decoration:underline;">Unsubscribe from marketing emails</a>.`
      : 'This is a service communication regarding your AutoVerse account.';

  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background-color:#06070a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#f5f7fa;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#06070a;padding:36px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background-color:#0e1118;border:1px solid #1e2536;border-radius:12px;overflow:hidden;">
            <tr>
              <td style="height:3px;background:linear-gradient(90deg,#2563eb,#7c3aed);"></td>
            </tr>
            <tr>
              <td style="padding:28px 32px 18px 32px;border-bottom:1px solid #192030;">
                <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#60a5fa;font-weight:700;">
                  ${escapeHtml(template.eyebrow)}
                </p>
                <h1 style="margin:10px 0 0 0;font-size:22px;line-height:1.25;font-weight:600;color:#ffffff;">
                  ${safeHeadline}
                </h1>
              </td>
            </tr>
            <tr>
              <td style="padding:26px 32px;">
                ${paragraphs}
                ${
                  resolvedCtaLabel
                    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 8px 0;">
                  <tr>
                    <td align="center" style="border-radius:8px;background-color:#2563eb;">
                      <a href="${escapeHtml(safeCtaUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 24px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">
                        ${resolvedCtaLabel}
                      </a>
                    </td>
                  </tr>
                </table>`
                    : ''
                }
              </td>
            </tr>
            <tr>
              <td style="padding:18px 32px;background-color:#090b10;border-top:1px solid #192030;">
                <p style="margin:0;font-size:11px;line-height:1.55;color:#64748b;">
                  ${footerNote}
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

/**
 * Resolves eligible recipient list from Supabase Auth + user_preferences consent rows.
 * Enforces marketing opt-in strictly and never sends promotional emails without consent.
 */
export async function resolveEligibleRecipients(
  supabase,
  { audienceType, campaignType, topic, recipientEmail }
) {
  const { data: prefsRows, error: prefsErr } = await supabase
    .from('user_preferences')
    .select(
      'user_id, marketing_opt_in, communication_topics, unsubscribe_token, unsubscribed_at'
    );

  if (prefsErr) {
    throw new Error(`Unable to read recipient preferences: ${prefsErr.message}`);
  }

  const prefsByUserId = new Map(
    (prefsRows ?? []).map((row) => [row.user_id, row])
  );

  // Collect all registered users cleanly
  const users = [];
  let page = 1;
  while (true) {
    const { data: userPage, error: usersErr } = await supabase.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (usersErr) {
      throw new Error(`Unable to list registered users: ${usersErr.message}`);
    }
    const batch = userPage?.users ?? [];
    users.push(...batch);
    if (batch.length < 200) break;
    page += 1;
  }

  const activeUsers = users.filter((u) => {
    if (!u.email) return false;
    if (u.banned_until && Date.parse(u.banned_until) > Date.now()) return false;
    return true;
  });

  if (audienceType === 'individual') {
    const match = activeUsers.find(
      (u) => u.email.toLowerCase() === recipientEmail.toLowerCase()
    );
    if (!match) {
      return [];
    }
    const pref = prefsByUserId.get(match.id);
    if (campaignType === 'marketing') {
      if (!pref?.marketing_opt_in || pref?.unsubscribed_at) {
        return [];
      }
    }
    return [
      {
        userId: match.id,
        email: match.email,
        unsubscribeToken: pref?.unsubscribe_token || '',
      },
    ];
  }

  // Bulk marketing audiences require explicit marketing_opt_in and no unsubscribed_at
  return activeUsers
    .filter((u) => {
      const pref = prefsByUserId.get(u.id);
      if (!pref || !pref.marketing_opt_in || pref.unsubscribed_at) {
        return false;
      }
      if (audienceType === 'topic_subscribers') {
        const topics = Array.isArray(pref.communication_topics)
          ? pref.communication_topics
          : [];
        return topics.includes(topic);
      }
      return true;
    })
    .map((u) => ({
      userId: u.id,
      email: u.email,
      unsubscribeToken: prefsByUserId.get(u.id)?.unsubscribe_token || '',
    }));
}

async function sendSingleViaResend({
  fetchImpl,
  apiKey,
  fromEmail,
  replyTo,
  to,
  subject,
  html,
  headers = {},
}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  if (typeof timer.unref === 'function') timer.unref();

  try {
    const payload = {
      from: fromEmail,
      to: [to],
      subject,
      html,
      headers,
    };
    if (replyTo) payload.reply_to = replyTo;

    const response = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        error: data?.message || `Resend HTTP ${response.status}`,
      };
    }

    return {
      ok: true,
      messageId: data?.id || null,
    };
  } catch (err) {
    return {
      ok: false,
      error: err?.name === 'AbortError' ? 'Resend request timed out' : 'Network error sending email',
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Executes an email campaign through Resend with duplicate prevention,
 * consent filtering, campaign logging, and admin audit recording.
 */
export async function executeEmailCampaign({
  supabase,
  adminUser,
  payload,
  ipAddress = null,
  fetchImpl = fetch,
}) {
  const resendConfig = getResendConfig();
  if (!resendConfig.isConfigured) {
    const err = new Error(
      'Resend API key is not configured on the backend (set RESEND_API_KEY in server/.env).'
    );
    err.statusCode = 503;
    err.code = 'RESEND_NOT_CONFIGURED';
    throw err;
  }

  // Prevent accidental duplicate submissions via idempotencyKey
  if (payload.idempotencyKey) {
    const { data: existing } = await supabase
      .from('admin_email_campaigns')
      .select('*')
      .eq('idempotency_key', payload.idempotencyKey)
      .maybeSingle();

    if (existing) {
      return { duplicate: true, campaign: existing };
    }
  }

  const recipients = await resolveEligibleRecipients(supabase, payload);
  if (recipients.length === 0) {
    const err = new Error(
      payload.campaignType === 'marketing'
        ? 'No eligible opted-in recipients matched this audience. Unsubscribed or non-consenting users were excluded.'
        : 'Specified recipient account was not found or is suspended.'
    );
    err.statusCode = 400;
    err.code = 'NO_ELIGIBLE_RECIPIENTS';
    throw err;
  }

  const appBase = getAppBaseUrl();
  const messageIds = [];
  const providerResponses = [];
  let sentCount = 0;
  let failedCount = 0;

  for (const recipient of recipients) {
    const html = renderEmailHtml({
      ...payload,
      unsubscribeToken: recipient.unsubscribeToken,
    });

    const headers =
      payload.campaignType === 'marketing' && recipient.unsubscribeToken
        ? {
            'List-Unsubscribe': `<${appBase}/unsubscribe?token=${encodeURIComponent(
              recipient.unsubscribeToken
            )}>`,
          }
        : {};

    const sendRes = await sendSingleViaResend({
      fetchImpl,
      apiKey: resendConfig.apiKey,
      fromEmail: resendConfig.fromEmail,
      replyTo: resendConfig.replyTo,
      to: recipient.email,
      subject: payload.subject,
      html,
      headers,
    });

    if (sendRes.ok) {
      sentCount += 1;
      if (sendRes.messageId) messageIds.push(sendRes.messageId);
      providerResponses.push({
        status: 'sent',
        id: sendRes.messageId,
      });
    } else {
      failedCount += 1;
      providerResponses.push({
        status: 'failed',
        error: sendRes.error,
      });
    }
  }

  const finalStatus =
    sentCount === recipients.length
      ? 'sent'
      : sentCount > 0
        ? 'partial'
        : 'failed';

  const previewHtml = renderEmailHtml({
    ...payload,
    unsubscribeToken: 'preview-token',
  });

  const { data: campaignRow, error: insertErr } = await supabase
    .from('admin_email_campaigns')
    .insert({
      sender_user_id: adminUser.id,
      sender_email: adminUser.email,
      sender_identity: resendConfig.fromEmail,
      subject: payload.subject,
      template_key: payload.templateKey,
      campaign_type: payload.campaignType,
      body_html: previewHtml,
      audience_type: payload.audienceType,
      audience_filter: {
        topic: payload.topic || null,
        hasIndividualTarget: payload.audienceType === 'individual',
      },
      recipient_count: recipients.length,
      sent_count: sentCount,
      failed_count: failedCount,
      provider: 'resend',
      provider_message_ids: messageIds,
      provider_responses: providerResponses,
      status: finalStatus,
      idempotency_key: payload.idempotencyKey || null,
      sent_at: new Date().toISOString(),
    })
    .select('*')
    .single();

  if (insertErr) {
    throw new Error(`Campaign sent but history logging failed: ${insertErr.message}`);
  }

  await recordAuditLog(supabase, {
    actorUserId: adminUser.id,
    actorEmail: adminUser.email,
    action: 'email.campaign_send',
    entityType: 'email_campaign',
    entityId: campaignRow.id,
    entityLabel: payload.subject,
    metadata: {
      templateKey: payload.templateKey,
      campaignType: payload.campaignType,
      audienceType: payload.audienceType,
      recipientCount: recipients.length,
      sentCount,
      failedCount,
      status: finalStatus,
    },
    ipAddress,
  });

  return {
    duplicate: false,
    campaign: campaignRow,
  };
}
