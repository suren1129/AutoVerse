import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, MailX } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { Button } from '@/components/ui/Button';
import { submitUnsubscribeToken } from '@/services/api/adminApi';
import { ROUTES } from '@/constants/navigation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function UnsubscribePage() {
  useDocumentTitle('Email Preferences · Unsubscribe', {
    noindex: true,
    canonicalPath: '/unsubscribe',
  });

  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [status, setStatus] = useState(token ? 'loading' : 'invalid');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('invalid');
      setMessage('Missing unsubscribe token.');
      return undefined;
    }

    let active = true;
    setStatus('loading');
    submitUnsubscribeToken(token)
      .then((res) => {
        if (!active) return;
        setStatus('done');
        setMessage(
          res.message || 'You have been unsubscribed from AutoVerse marketing emails.'
        );
      })
      .catch((err) => {
        if (!active) return;
        setStatus('error');
        setMessage(err?.message || 'Unable to process unsubscribe request.');
      });

    return () => {
      active = false;
    };
  }, [token]);

  return (
    <Container className="py-20 max-w-lg">
      <div className="av-surface-panel p-8 text-center space-y-4">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-[var(--av-radius-sm)] bg-[var(--av-bg-elevated)] border border-[var(--av-border-default)] text-[var(--av-accent-ice)]">
          {status === 'done' ? (
            <CheckCircle2 className="h-6 w-6 text-emerald-400" aria-hidden="true" />
          ) : status === 'error' || status === 'invalid' ? (
            <AlertCircle className="h-6 w-6 text-rose-400" aria-hidden="true" />
          ) : (
            <MailX className="h-6 w-6 animate-pulse" aria-hidden="true" />
          )}
        </div>

        <h1 className="font-display text-2xl font-semibold text-white">
          {status === 'done'
            ? 'Unsubscribed'
            : status === 'loading'
              ? 'Updating Preferences...'
              : 'Unsubscribe Link Issue'}
        </h1>

        <p className="text-sm text-[var(--av-text-secondary)] leading-relaxed">
          {message || 'Processing your marketing communication opt-out request...'}
        </p>

        <div className="pt-2 flex justify-center gap-3">
          <Button to={ROUTES.HOME} variant="secondary" size="sm">
            Return to AutoVerse
          </Button>
          <Button to={ROUTES.PROFILE} variant="ghost" size="sm">
            Manage Profile
          </Button>
        </div>
      </div>
    </Container>
  );
}

export default UnsubscribePage;
