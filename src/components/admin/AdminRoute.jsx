import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { AuthLoadingState } from '@/components/auth/AuthLoadingState';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { checkAdminAccess } from '@/services/api/adminApi';
import { ROUTES } from '@/constants/navigation';

/**
 * Protects all `/admin/*` routes by verifying both authenticated session
 * and live server-side ADMIN authorization via `/api/admin/me`.
 */
export function AdminRoute({ children }) {
  const { isAuthenticated, authLoading, user } = useAuth();
  const location = useLocation();

  const [verifying, setVerifying] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (authLoading) return undefined;
    if (!isAuthenticated) {
      setVerifying(false);
      setAuthorized(false);
      return undefined;
    }

    let active = true;
    setVerifying(true);
    setServerError('');

    checkAdminAccess()
      .then((res) => {
        if (!active) return;
        setAuthorized(Boolean(res?.isAdmin));
        setVerifying(false);
      })
      .catch((err) => {
        if (!active) return;
        setAuthorized(false);
        if (err?.status !== 401 && err?.status !== 403) {
          setServerError(
            err?.message || 'Unable to verify administrator session with backend.'
          );
        }
        setVerifying(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, isAuthenticated, user?.id]);

  if (authLoading || verifying) {
    return (
      <div className="min-h-svh flex items-center bg-[var(--av-bg-void)]">
        <Container className="py-20 max-w-xl">
          <AuthLoadingState label="Verifying administrator privileges..." />
        </Container>
      </div>
    );
  }

  if (!isAuthenticated) {
    const dest = `${location.pathname}${location.search}`;
    return (
      <Navigate
        to={`${ROUTES.LOGIN}?redirect=${encodeURIComponent(dest)}`}
        state={{ from: dest }}
        replace
      />
    );
  }

  if (!authorized) {
    return (
      <div className="min-h-svh flex items-center bg-[var(--av-bg-void)]">
        <Container className="py-20 max-w-lg">
          <div className="av-surface-panel p-8 text-center" role="alert">
            <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-[var(--av-radius-sm)] bg-[rgba(239,68,68,0.12)] border border-[rgba(239,68,68,0.3)] text-[var(--av-status-danger)]">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="font-display text-2xl font-semibold text-[var(--av-text-primary)]">
              {serverError ? 'Admin Verification Unavailable' : 'Access Restricted'}
            </h1>
            <p className="mt-2.5 text-sm text-[var(--av-text-secondary)] leading-relaxed">
              {serverError
                ? serverError
                : 'This console is restricted to authorized AutoVerse administrators. Customer accounts do not have permission to view or modify catalog administration records.'}
            </p>
            <div className="mt-6 flex justify-center">
              <Button to={ROUTES.CARS} variant="secondary">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Return to AutoVerse</span>
              </Button>
            </div>
          </div>
        </Container>
      </div>
    );
  }

  return children;
}
