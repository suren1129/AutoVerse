import { Navigate } from 'react-router-dom';
import { Container } from '@/components/layout/Container';
import { AuthLoadingState, AuthShell, ForgotPasswordForm } from '@/components/auth';
import { useAuth } from '@/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { ROUTES } from '@/constants/navigation';

export function ForgotPasswordPage() {
  useDocumentTitle('Forgot Password', {
    description: 'Request a secure password reset link for your AutoVerse account.',
    noindex: true,
    canonicalPath: ROUTES.FORGOT_PASSWORD,
  });

  const { isAuthenticated, authLoading } = useAuth();

  if (authLoading) {
    return (
      <Container className="py-20 max-w-xl">
        <AuthLoadingState label="Checking session..." />
      </Container>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={ROUTES.CARS} replace />;
  }

  return (
    <AuthShell
      eyebrow="Account Recovery"
      headline="RECOVER YOUR ACCESS."
      description="Request a time-limited recovery email so you can set a fresh password and regain access to your saved garage."
      image="/images/car-sports-sedan.jpg"
      imageAlt="Sports sedan profiled in crisp metallic obsidian studio lighting"
      formBadge="Password Recovery"
      formTitle="Forgot your password?"
      formSubtitle="We will send a verified reset link directly to your inbox."
    >
      <ForgotPasswordForm loginTo={ROUTES.LOGIN} />
    </AuthShell>
  );
}

export default ForgotPasswordPage;
