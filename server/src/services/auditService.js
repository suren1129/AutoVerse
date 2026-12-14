const SENSITIVE_KEY_PATTERN = /(password|token|secret|api_?key|authorization|cookie)/i;

function sanitizeMetadataValue(value, depth = 0) {
  if (depth > 3) return null;
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return value.slice(0, 300);
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => sanitizeMetadataValue(item, depth + 1));
  }
  if (typeof value === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(value).slice(0, 25)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) continue;
      clean[k] = sanitizeMetadataValue(v, depth + 1);
    }
    return clean;
  }
  return String(value).slice(0, 200);
}

/**
 * Persists a sanitized administrative audit event into `public.admin_audit_logs`.
 * Never stores passwords, auth tokens, or secret keys.
 */
export async function recordAuditLog(
  supabase,
  {
    actorUserId = null,
    actorEmail = null,
    action,
    entityType,
    entityId = null,
    entityLabel = null,
    metadata = {},
    ipAddress = null,
  }
) {
  if (!supabase || !action || !entityType) {
    return { recorded: false };
  }

  try {
    const { error } = await supabase.from('admin_audit_logs').insert({
      actor_user_id: actorUserId,
      actor_email: actorEmail,
      action: String(action).slice(0, 100),
      entity_type: String(entityType).slice(0, 60),
      entity_id: entityId ? String(entityId).slice(0, 120) : null,
      entity_label: entityLabel ? String(entityLabel).slice(0, 160) : null,
      metadata: sanitizeMetadataValue(metadata) || {},
      ip_address: ipAddress ? String(ipAddress).slice(0, 64) : null,
    });

    if (error) {
      return { recorded: false, error: error.message };
    }
    return { recorded: true };
  } catch (err) {
    return { recorded: false, error: err?.message || 'Audit log failed' };
  }
}
