import { Navigate, useLocation } from 'react-router-dom';
import { Container } from '@/components/layout/Container';
import { AuthLoadingState } from '@/components/auth/AuthLoadingState';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/constants/navigation';
import { sanitizeRedirectPath } from '@/utils/authRedirect';

/**
 * Guards authenticated-only routes by redirecting unauthenticated visitors
 * to `/login` while safely preserving their requested internal destination.
 */
export function ProtectedRoute({ children }) {
  const { isAuthenticated, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading) {
    return (
      <Container className="py-16 max-w-xl">
        <AuthLoadingState label="Restoring session..." />
      </Container>
    );
  }

  if (!isAuthenticated) {
    const destination = sanitizeRedirectPath(
      `${location.pathname}${location.search}${location.hash}`,
      ROUTES.PROFILE
    );
    const loginPath = `${ROUTES.LOGIN}?redirect=${encodeURIComponent(destination)}`;

    return (
      <Navigate
        to={loginPath}
        state={{ from: destination }}
        replace
      />
    );
  }

  return children;
}
