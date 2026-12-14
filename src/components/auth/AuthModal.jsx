import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, X } from 'lucide-react';
import { LoginForm } from '@/components/auth/LoginForm';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { ForgotPasswordForm } from '@/components/auth/ForgotPasswordForm';
import { useAuth } from '@/hooks/useAuth';

export function AuthModal({ isOpen, initialMode = 'login', onClose }) {
  const { isConfigured, supabaseStatus } = useAuth();
  const [mode, setMode] = useState(initialMode);

  useEffect(() => {
    if (!isOpen) return undefined;
    setMode(initialMode);
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, initialMode, onClose]);

  const title =
    mode === 'register'
      ? 'Create AutoVerse Account'
      : mode === 'forgot'
        ? 'Reset Your Password'
        : 'Sign In to AutoVerse';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="relative w-full max-w-md rounded-[var(--av-radius-md)] border border-[var(--av-border-default)] bg-[var(--av-bg-charcoal)] p-6 shadow-[var(--av-shadow-lg)]"
          >
            <div className="flex items-start justify-between gap-4 pb-4 mb-5 border-b border-[var(--av-border-subtle)]">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--av-accent-ice)] mb-1">
                  AutoVerse Account
                </p>
                <h2
                  id="auth-modal-title"
                  className="font-display text-xl font-semibold text-[var(--av-text-primary)]"
                >
                  {title}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close authentication modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] text-[var(--av-text-secondary)] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {!isConfigured && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-[var(--av-radius-sm)] border border-[rgba(245,158,11,0.38)] bg-[#19140c] p-3 text-xs text-[#fde68a]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-[var(--av-status-warning)] mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-medium">Supabase Auth Not Configured</p>
                  <p className="mt-1 opacity-85">
                    Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to <code>.env.local</code> to enable account sign-in.
                    {supabaseStatus.missingKeys?.length ? ` (Missing: ${supabaseStatus.missingKeys.join(', ')})` : ''}
                  </p>
                </div>
              </div>
            )}

            {mode === 'login' && (
              <LoginForm
                onSuccess={onClose}
                onSwitchToRegister={() => setMode('register')}
                onForgotPassword={() => setMode('forgot')}
              />
            )}

            {mode === 'register' && (
              <RegisterForm
                onSuccess={onClose}
                onSwitchToLogin={() => setMode('login')}
              />
            )}

            {mode === 'forgot' && (
              <ForgotPasswordForm onBackToLogin={() => setMode('login')} />
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
