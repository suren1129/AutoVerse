import { ArrowLeft } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/navigation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Page Not Found', {
    description: 'The requested AutoVerse page could not be found.',
    noindex: true,
  });

  return (
    <Container className="py-24 md:py-32">
      <div className="max-w-xl">
        <Badge tone="violet" className="mb-5">
          404 · Route Unavailable
        </Badge>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-[-0.03em] text-[var(--av-text-primary)] mb-4">
          Destination not found.
        </h1>
        <p className="text-base text-[var(--av-text-secondary)] leading-relaxed mb-8">
          The route you requested does not exist in AutoVerse. Return to the main
          platform overview or explore our Cars and Bikes catalogues.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button to={ROUTES.HOME} variant="primary">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Home
          </Button>
          <Button to={ROUTES.CARS} variant="secondary">
            Explore Cars
          </Button>
        </div>
      </div>
    </Container>
  );
}

export default NotFoundPage;
