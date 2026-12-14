import { Component } from 'react';
import { AlertTriangle, RefreshCw, RotateCcw } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

/**
 * React error boundary for graceful runtime failure recovery at both root
 * and per-route levels without exposing sensitive internals.
 */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    const safeProdMessage =
      'Something went wrong while rendering this view. Please retry or return to the homepage.';
    const message = import.meta.env.PROD
      ? safeProdMessage
      : error?.message || safeProdMessage;

    return {
      hasError: true,
      errorMessage: message,
    };
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  componentDidCatch(error, errorInfo) {
    if (import.meta.env.DEV) {
      console.error('[AutoVerse ErrorBoundary]', error, errorInfo);
    } else {
      console.error('[AutoVerse ErrorBoundary] Runtime UI recovery triggered.');
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  handleGoHome = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.assign('/');
  };

  render() {
    if (this.state.hasError) {
      const isRouteVariant = this.props.variant === 'route';

      return (
        <div
          className={cn(
            'flex items-center bg-[var(--av-bg-void)] text-[var(--av-text-primary)]',
            isRouteVariant ? 'min-h-[60vh]' : 'min-h-svh'
          )}
          role="alert"
        >
          <Container className="py-16">
            <div className="max-w-lg av-surface-panel p-8">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--av-radius-sm)] bg-[rgba(239,68,68,0.12)] border border-[rgba(239,68,68,0.3)] text-[var(--av-status-danger)] mb-5">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <h1 className="font-display text-2xl font-semibold mb-2">
                Unable to load view
              </h1>
              <p className="text-sm text-[var(--av-text-secondary)] mb-6 leading-relaxed">
                {this.state.errorMessage}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Button onClick={this.handleRetry} variant="primary">
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>Try Again</span>
                </Button>
                <Button onClick={this.handleGoHome} variant="secondary">
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Return to Home</span>
                </Button>
              </div>
            </div>
          </Container>
        </div>
      );
    }

    return this.props.children;
  }
}
