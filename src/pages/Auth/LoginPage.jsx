import { useMemo } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Container } from '@/components/layout/Container';
import { AuthLoadingState, AuthShell, LoginForm } from '@/components/auth';
import { useAuth } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { extractRedirectTarget } from '@/utils/authRedirect';
import { ROUTES } from '@/constants/navigation';

export function LoginPage() {
  useDocumentTitle('Sign In', {
    description:
      'Sign in to your AutoVerse account to sync your vehicle wishlist, saved comparisons, and automotive preferences.',
    noindex: true,
    canonicalPath: ROUTES.LOGIN,
  });

  const { isAuthenticated, authLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const redirectTarget = useMemo(
    () => extractRedirectTarget(location, ROUTES.CARS),
    [location]
  );

  const searchParams = useMemo(
    () => new URLSearchParams(location.search),
    [location.search]
  );

  const statusNotice =
    searchParams.get('reset') === 'success'
      ? 'Your password has been updated. Sign in with your new password.'
      : '';

  const preservedQuery = searchParams.get('redirect')
    ? `?redirect=${encodeURIComponent(redirectTarget)}`
    : '';
  const hasExplicitRedirect = Boolean(
    searchParams.get('redirect') || location.state?.from
  );

  if (authLoading) {
    return (
      <Container className="py-20 max-w-xl">
        <AuthLoadingState label="Restoring session..." />
      </Container>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={redirectTarget} replace />;
  }

  return (
    <AuthShell
      eyebrow="Driver Portal"
      headline="YOUR NEXT DRIVE STARTS HERE."
      description="Access your saved vehicle shortlist, pick up side-by-side comparisons on any device, and keep your Indian automotive preferences synced."
      image="/images/hero-supercar.jpg"
      imageAlt="Dark performance coupe photographed under architectural studio lighting"
      formBadge="AutoVerse Account"
      formTitle="Welcome back"
      formSubtitle="Sign in with your email address and password to continue."
    >
      <LoginForm
        onSuccess={() => navigate(redirectTarget, { replace: true })}
        registerTo={`${ROUTES.REGISTER}${preservedQuery}`}
        forgotPasswordTo={ROUTES.FORGOT_PASSWORD}
        statusNotice={statusNotice}
        redirectPath={hasExplicitRedirect ? redirectTarget : null}
      />
    </AuthShell>
  );
}

export default LoginPage;
