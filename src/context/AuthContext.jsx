import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from '@/context/contextInstances';
import { getSupabaseStatus, supabase } from '@/lib/supabaseClient';
import {
  getAuthPersistenceMode,
  setAuthPersistenceMode,
} from '@/services/supabase/sessionStorage';
import {
  clearPostAuthRedirect,
  savePostAuthRedirect,
} from '@/utils/authRedirect';

const RECOVERY_SESSION_KEY = 'av_recovery_pending';
const INVITE_SESSION_KEY = 'av_invite_pending';

function readInitialFlowFlag(typeValue, storageKey) {
  try {
    if (typeof window === 'undefined') return false;
    const hash = window.location.hash || '';
    const search = window.location.search || '';
    if (
      hash.includes(`type=${typeValue}`) ||
      search.includes(`type=${typeValue}`)
    ) {
      window.sessionStorage.setItem(storageKey, '1');
      return true;
    }
    return window.sessionStorage.getItem(storageKey) === '1';
  } catch {
    return false;
  }
}

function setFlowStorage(storageKey, active) {
  try {
    if (typeof window === 'undefined') return;
    if (active) {
      window.sessionStorage.setItem(storageKey, '1');
    } else {
      window.sessionStorage.removeItem(storageKey);
    }
  } catch {
    // Ignore restricted storage contexts
  }
}

function toFriendlyAuthError(error, fallbackMessage) {
  const raw = String(error?.message || '').trim();
  const lower = raw.toLowerCase();

  if (!raw) return fallbackMessage;
  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email address or password. Please check your credentials and try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please verify your email address before signing in. Check your inbox for the confirmation link.';
  }
  if (
    lower.includes('user already registered') ||
    lower.includes('already been registered')
  ) {
    return 'An account with this email address already exists. Try signing in or resetting your password.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many authentication attempts. Please wait a moment and try again.';
  }
  if (
    lower.includes('expired') ||
    lower.includes('invalid otp') ||
    lower.includes('token has expired')
  ) {
    return 'This verification code or link has expired or is no longer valid. Please request a new one.';
  }
  if (lower.includes('reauthentication') || lower.includes('nonce')) {
    return 'Reauthentication required. Send a security verification code to your email first.';
  }
  if (
    lower.includes('same password') ||
    lower.includes('different from the old password')
  ) {
    return 'Your new password must be different from your previous password.';
  }
  if (lower.includes('password should be at least')) {
    return 'Password must be at least 8 characters long.';
  }
  if (lower.includes('provider is not enabled') || lower.includes('unsupported provider')) {
    return 'Google Sign-In is not enabled in the Supabase project yet. Enable Google under Authentication → Providers, or sign in with email.';
  }
  if (lower.includes('fetch') || lower.includes('network')) {
    return 'Unable to reach the authentication service. Please check your internet connection.';
  }

  return raw;
}

export function AuthProvider({ children }) {
  const supabaseStatus = getSupabaseStatus();
  const isConfigured = supabaseStatus.isConfigured && Boolean(supabase);

  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(isConfigured);
  const [authError, setAuthError] = useState('');
  const [passwordRecoveryMode, setPasswordRecoveryMode] = useState(() =>
    readInitialFlowFlag('recovery', RECOVERY_SESSION_KEY)
  );
  const [inviteSetupMode, setInviteSetupMode] = useState(() =>
    readInitialFlowFlag('invite', INVITE_SESSION_KEY)
  );
  const [hasAdminRoleRow, setHasAdminRoleRow] = useState(false);

  useEffect(() => {
    if (!isConfigured || !supabase || !user?.id) {
      setHasAdminRoleRow(false);
      return undefined;
    }

    let active = true;
    supabase
      .from('admin_roles')
      .select('role, is_active')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active || error) return;
        setHasAdminRoleRow(
          Boolean(data && data.role === 'admin' && data.is_active === true)
        );
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [isConfigured, user?.id]);

  useEffect(() => {
    if (!isConfigured || !supabase) {
      setAuthLoading(false);
      return undefined;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) {
          setAuthError(toFriendlyAuthError(error, 'Unable to restore session.'));
        }
        setSession(data?.session ?? null);
        setUser(data?.session?.user ?? null);
        setAuthLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setSession(null);
        setUser(null);
        setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession ?? null);
      setUser(nextSession?.user ?? null);
      setAuthLoading(false);

      if (event === 'PASSWORD_RECOVERY') {
        setFlowStorage(RECOVERY_SESSION_KEY, true);
        setPasswordRecoveryMode(true);
      } else if (event === 'SIGNED_OUT') {
        setFlowStorage(RECOVERY_SESSION_KEY, false);
        setFlowStorage(INVITE_SESSION_KEY, false);
        setPasswordRecoveryMode(false);
        setInviteSetupMode(false);
        setAuthError('');
      }
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, [isConfigured]);

  const refreshSession = useCallback(async () => {
    if (!supabase) {
      return { session: null, user: null, error: null };
    }
    const { data, error } = await supabase.auth.getSession();
    if (!error) {
      setSession(data?.session ?? null);
      setUser(data?.session?.user ?? null);
    }
    setAuthLoading(false);
    return {
      session: data?.session ?? null,
      user: data?.session?.user ?? null,
      error: error
        ? toFriendlyAuthError(error, 'Unable to refresh session.')
        : null,
    };
  }, []);

  const signUpWithEmail = useCallback(
    async ({ email, password, fullName, redirectPath = null }) => {
      if (!supabase) {
        return {
          ok: false,
          error: 'Supabase authentication is not configured yet.',
        };
      }

      if (redirectPath) {
        savePostAuthRedirect(redirectPath);
      } else {
        clearPostAuthRedirect();
      }

      setAuthError('');
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName?.trim() || '',
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

    if (error) {
      const friendly = toFriendlyAuthError(error, 'Unable to create account.');
      setAuthError(friendly);
      return { ok: false, error: friendly };
    }

    const isDuplicateObfuscated =
      Array.isArray(data?.user?.identities) && data.user.identities.length === 0;
    if (isDuplicateObfuscated) {
      const duplicateMessage =
        'An account with this email address already exists. Please sign in or use Forgot Password.';
      setAuthError(duplicateMessage);
      return { ok: false, error: duplicateMessage, isDuplicate: true };
    }

    const needsEmailVerification = Boolean(data.user && !data.session);
    return {
      ok: true,
      user: data.user,
      session: data.session,
      needsEmailVerification,
    };
  }, []);

  const signInWithEmail = useCallback(
    async ({ email, password, rememberMe = true }) => {
      if (!supabase) {
        return {
          ok: false,
          error: 'Supabase authentication is not configured yet.',
        };
      }

      setAuthPersistenceMode(rememberMe ? 'local' : 'session');
      setAuthError('');
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        const friendly = toFriendlyAuthError(error, 'Unable to sign in.');
        setAuthError(friendly);
        return { ok: false, error: friendly };
      }

      setFlowStorage(RECOVERY_SESSION_KEY, false);
      setPasswordRecoveryMode(false);
      return { ok: true, user: data.user, session: data.session };
    },
    []
  );

  /**
   * Starts Google OAuth via Supabase Auth, preserving Remember Me persistence
   * and protected redirect paths across the external redirect round-trip.
   */
  const signInWithGoogle = useCallback(
    async ({ redirectPath = null, rememberMe = true } = {}) => {
      if (!supabase) {
        return {
          ok: false,
          error: 'Supabase authentication is not configured yet.',
        };
      }

      setAuthPersistenceMode(rememberMe ? 'local' : 'session');

      if (redirectPath) {
        savePostAuthRedirect(redirectPath);
      } else {
        clearPostAuthRedirect();
      }

      setAuthError('');
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        const friendly = toFriendlyAuthError(
          error,
          'Unable to start Google Sign-In. Please try again.'
        );
        setAuthError(friendly);
        return { ok: false, error: friendly };
      }

      return { ok: true, url: data?.url || null };
    },
    []
  );

  /**
   * Sends a one-time Magic Link + 6-digit OTP email (uses Supabase `Magic link or OTP` template).
   */
  const signInWithMagicLink = useCallback(
    async (email, redirectPath = null, rememberMe = true) => {
      if (!supabase) {
        return {
          ok: false,
          error: 'Supabase authentication is not configured yet.',
        };
      }

      setAuthPersistenceMode(rememberMe ? 'local' : 'session');

      if (redirectPath) {
        savePostAuthRedirect(redirectPath);
      } else {
        clearPostAuthRedirect();
      }

      setAuthError('');
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          shouldCreateUser: true,
        },
      });

      if (error) {
        const friendly = toFriendlyAuthError(
          error,
          'Unable to send magic sign-in link.'
        );
        setAuthError(friendly);
        return { ok: false, error: friendly };
      }

      return { ok: true };
    },
    []
  );

  /**
   * Verifies a 6-digit email OTP code sent by `signInWithOtp`.
   */
  const verifyEmailOtp = useCallback(
    async ({ email, token, rememberMe = true }) => {
      if (!supabase) {
        return {
          ok: false,
          error: 'Supabase authentication is not configured yet.',
        };
      }

      setAuthPersistenceMode(rememberMe ? 'local' : 'session');
      setAuthError('');
      const { data, error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: token.trim(),
        type: 'email',
      });

      if (error) {
        const friendly = toFriendlyAuthError(
          error,
          'Unable to verify one-time code.'
        );
        setAuthError(friendly);
        return { ok: false, error: friendly };
      }

      return { ok: true, user: data.user, session: data.session };
    },
    []
  );

  const signOut = useCallback(async () => {
    if (!supabase) return { ok: true };
    setAuthError('');
    const { error } = await supabase.auth.signOut();
    if (error) {
      const friendly = toFriendlyAuthError(error, 'Unable to sign out.');
      setAuthError(friendly);
      return { ok: false, error: friendly };
    }
    setFlowStorage(RECOVERY_SESSION_KEY, false);
    setFlowStorage(INVITE_SESSION_KEY, false);
    setPasswordRecoveryMode(false);
    setInviteSetupMode(false);
    setSession(null);
    setUser(null);
    return { ok: true };
  }, []);

  const requestPasswordReset = useCallback(async (email) => {
    if (!supabase) {
      return {
        ok: false,
        error: 'Supabase authentication is not configured yet.',
      };
    }
    setAuthError('');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      return {
        ok: false,
        error: toFriendlyAuthError(
          error,
          'Unable to send password recovery email.'
        ),
      };
    }
    return { ok: true };
  }, []);

  /**
   * Dispatches a 6-digit security verification code using Supabase's `Reauthentication` template.
   */
  const sendReauthenticationCode = useCallback(async () => {
    if (!supabase) {
      return {
        ok: false,
        error: 'Supabase authentication is not configured yet.',
      };
    }

    const { error } = await supabase.auth.reauthenticate();
    if (error) {
      return {
        ok: false,
        error: toFriendlyAuthError(
          error,
          'Unable to send reauthentication code.'
        ),
      };
    }

    return { ok: true };
  }, []);

  const updatePassword = useCallback(async (newPassword, nonce = '') => {
    if (!supabase) {
      return { ok: false, error: 'Supabase authentication is not configured.' };
    }

    const payload = nonce?.trim()
      ? { password: newPassword, nonce: nonce.trim() }
      : { password: newPassword };

    const { error } = await supabase.auth.updateUser(payload);
    if (error) {
      const rawLower = String(error?.message || '').toLowerCase();
      return {
        ok: false,
        requiresReauth:
          rawLower.includes('reauthentication') || rawLower.includes('nonce'),
        error: toFriendlyAuthError(error, 'Unable to update password.'),
      };
    }
    setFlowStorage(RECOVERY_SESSION_KEY, false);
    setFlowStorage(INVITE_SESSION_KEY, false);
    setPasswordRecoveryMode(false);
    setInviteSetupMode(false);
    return { ok: true };
  }, []);

  /**
   * Requests an account email change (`Change email address` template).
   */
  const requestEmailChange = useCallback(async (newEmail) => {
    if (!supabase) {
      return { ok: false, error: 'Supabase authentication is not configured.' };
    }

    const { error } = await supabase.auth.updateUser(
      { email: newEmail.trim() },
      { emailRedirectTo: `${window.location.origin}/profile` }
    );
    if (error) {
      return {
        ok: false,
        error: toFriendlyAuthError(error, 'Unable to start email update.'),
      };
    }

    return { ok: true };
  }, []);

  const resendVerificationEmail = useCallback(async (email) => {
    if (!supabase) {
      return { ok: false, error: 'Supabase authentication is not configured.' };
    }
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      return {
        ok: false,
        error: toFriendlyAuthError(error, 'Unable to resend verification email.'),
      };
    }
    return { ok: true };
  }, []);

  const isAuthenticated = Boolean(user);
  const isEmailVerified = Boolean(
    user?.email_confirmed_at || user?.confirmed_at
  );
  const isAdmin = Boolean(
    user && (user.app_metadata?.role === 'admin' || hasAdminRoleRow)
  );

  const value = useMemo(
    () => ({
      isConfigured,
      supabaseStatus,
      session,
      user,
      isAuthenticated,
      isEmailVerified,
      isAdmin,
      authLoading,
      authError,
      passwordRecoveryMode,
      inviteSetupMode,
      signUpWithEmail,
      signInWithEmail,
      signInWithGoogle,
      signInWithMagicLink,
      verifyEmailOtp,
      signOut,
      requestPasswordReset,
      sendReauthenticationCode,
      updatePassword,
      requestEmailChange,
      resendVerificationEmail,
      refreshSession,
      getAuthPersistenceMode,
      setAuthPersistenceMode,
    }),
    [
      isConfigured,
      supabaseStatus,
      session,
      user,
      isAuthenticated,
      isEmailVerified,
      isAdmin,
      authLoading,
      authError,
      passwordRecoveryMode,
      inviteSetupMode,
      signUpWithEmail,
      signInWithEmail,
      signInWithGoogle,
      signInWithMagicLink,
      verifyEmailOtp,
      signOut,
      requestPasswordReset,
      sendReauthenticationCode,
      updatePassword,
      requestEmailChange,
      resendVerificationEmail,
      refreshSession,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
