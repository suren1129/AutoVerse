import { useMemo } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Container } from '@/components/layout/Container';
import { AuthLoadingState, AuthShell, RegisterForm } from '@/components/auth';
import { useAuth } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { extractRedirectTarget } from '@/utils/authRedirect';
import { ROUTES } from '@/constants/navigation';

export function RegisterPage() {
  useDocumentTitle('Create Account', {
    description:
      'Create an AutoVerse account to save vehicles, store vehicle comparisons, and personalize AI Advisor recommendations.',
    noindex: true,
    canonicalPath: ROUTES.REGISTER,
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

  const preservedQuery = searchParams.get('redirect')
    ? `?redirect=${encodeURIComponent(redirectTarget)}`
    : '';
  const hasExplicitRedirect = Boolean(
    searchParams.get('redirect') || location.state?.from
  );

  if (authLoading) {
    return (
      <Container className="py-20 max-w-xl">
        <AuthLoadingState label="Checking session..." />
      </Container>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={redirectTarget} replace />;
  }

  return (
    <AuthShell
      eyebrow="New Member Setup"
      headline="BUILD YOUR PERSONAL GARAGE."
      description="Create your AutoVerse profile to shortlist cars and motorcycles across devices and keep tailored budget preferences ready."
      image="/images/car-electric-gt.jpg"
      imageAlt="Electric grand tourer sedan lit against dark studio backdrop"
      formBadge="Create Account"
      formTitle="Get started"
      formSubtitle="Register in under a minute. Profile creation syncs automatically."
    >
      <RegisterForm
        onSuccess={() => navigate(redirectTarget, { replace: true })}
        loginTo={`${ROUTES.LOGIN}${preservedQuery}`}
        redirectPath={hasExplicitRedirect ? redirectTarget : null}
      />
    </AuthShell>
  );
}

export default RegisterPage;
