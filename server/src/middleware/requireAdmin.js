import { getSupabaseAdminClient } from '../config/supabaseAdmin.js';

function extractBearerToken(authHeader) {
  if (typeof authHeader !== 'string') return '';
  const match = authHeader.trim().match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

/**
 * Cryptographically verifies Supabase JWT and enforces server-side ADMIN authorization
 * using trusted app_metadata and/or public.admin_roles (never user-editable fields).
 */
export function createRequireAdminMiddleware({ supabaseClientOverride = null } = {}) {
  return async function requireAdmin(req, res, next) {
    try {
      const supabase = supabaseClientOverride || getSupabaseAdminClient();
      if (!supabase) {
        return res.status(503).json({
          error: {
            code: 'ADMIN_SERVICE_UNAVAILABLE',
            message:
              'Server Supabase admin credentials are not configured on the backend.',
          },
        });
      }

      const token = extractBearerToken(req.headers.authorization);
      if (!token) {
        return res.status(401).json({
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication token is required.',
          },
        });
      }

      const { data: userResult, error: userErr } = await supabase.auth.getUser(
        token
      );
      const user = userResult?.user;

      if (userErr || !user) {
        return res.status(401).json({
          error: {
            code: 'INVALID_TOKEN',
            message: 'Invalid or expired authentication session.',
          },
        });
      }

      // Deny banned/suspended accounts even with a short-lived unexpired JWT
      if (user.banned_until) {
        const banExpiry = Date.parse(user.banned_until);
        if (!Number.isNaN(banExpiry) && banExpiry > Date.now()) {
          return res.status(403).json({
            error: {
              code: 'ACCOUNT_SUSPENDED',
              message: 'This account is currently suspended.',
            },
          });
        }
      }

      const appRoleIsAdmin = user.app_metadata?.role === 'admin';
      let isAuthorizedAdmin = appRoleIsAdmin;

      // Cross-check dedicated admin_roles table (authoritative when present)
      try {
        const { data: roleRow, error: roleErr } = await supabase
          .from('admin_roles')
          .select('role, is_active')
          .eq('user_id', user.id)
          .maybeSingle();

        if (!roleErr && roleRow) {
          isAuthorizedAdmin =
            roleRow.role === 'admin' && roleRow.is_active === true;
        }
      } catch {
        // If migration 010 has not yet been applied, rely strictly on trusted app_metadata.role
      }

      if (!isAuthorizedAdmin) {
        return res.status(403).json({
          error: {
            code: 'FORBIDDEN',
            message: 'Administrator privileges are required for this action.',
          },
        });
      }

      req.adminUser = {
        id: user.id,
        email: user.email || '',
        fullName:
          user.user_metadata?.full_name || user.email?.split('@')[0] || 'Admin',
        role: 'admin',
      };
      req.supabaseAdmin = supabase;

      return next();
    } catch (err) {
      return next(err);
    }
  };
}
