import { Link } from 'react-router-dom';
import { Container } from '@/components/layout/Container';
import { BrandMark } from '@/components/common/BrandMark';
import { ROUTES } from '@/constants/navigation';
import { BRAND_META } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';

const PLATFORM_LINKS = [
  { label: 'Cars', path: ROUTES.CARS },
  { label: 'Bikes', path: ROUTES.BIKES },
  { label: 'Compare', path: ROUTES.COMPARE },
  { label: 'AI Advisor', path: ROUTES.ADVISOR },
];

const UTILITY_LINKS = [
  { label: 'Tools', path: ROUTES.TOOLS },
  { label: 'Wishlist', path: ROUTES.WISHLIST },
  { label: 'Profile', path: ROUTES.PROFILE },
];

const GUEST_LINKS = [
  { label: 'Home', path: ROUTES.HOME },
  { label: 'Sign In', path: ROUTES.LOGIN },
  { label: 'Create Account', path: ROUTES.REGISTER },
];

export function Footer() {
  const year = new Date().getFullYear();
  const { isAuthenticated } = useAuth();

  return (
    <footer className="border-t border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)]">
      <Container className="py-12 lg:py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-[var(--av-border-subtle)]">
          <div className="md:col-span-5 max-w-sm">
            <BrandMark showTag />
            <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
              About AutoVerse
            </p>
            <p className="mt-2 text-sm text-[var(--av-text-secondary)] leading-relaxed">
              An Indian-market automotive discovery and comparison platform built for
              discerning car and motorcycle buyers—bringing clear specifications,
              ownership tools, and AI guidance together.
            </p>
          </div>

          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8 text-sm">
            {isAuthenticated ? (
              <>
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--av-text-muted)] mb-3.5">
                    Discover
                  </p>
                  <ul className="flex flex-col gap-2.5 text-[var(--av-text-secondary)]">
                    {PLATFORM_LINKS.map((item) => (
                      <li key={item.path}>
                        <Link
                          to={item.path}
                          className="hover:text-[var(--av-text-primary)] transition-colors"
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--av-text-muted)] mb-3.5">
                    Ownership
                  </p>
                  <ul className="flex flex-col gap-2.5 text-[var(--av-text-secondary)]">
                    {UTILITY_LINKS.map((item) => (
                      <li key={item.path}>
                        <Link
                          to={item.path}
                          className="hover:text-[var(--av-text-primary)] transition-colors"
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            ) : (
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--av-text-muted)] mb-3.5">
                  Account Access
                </p>
                <ul className="flex flex-col gap-2.5 text-[var(--av-text-secondary)]">
                  {GUEST_LINKS.map((item) => (
                    <li key={item.path}>
                      <Link
                        to={item.path}
                        className="hover:text-[var(--av-text-primary)] transition-colors"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className={isAuthenticated ? 'col-span-2 sm:col-span-1' : 'col-span-1 sm:col-span-2'}>
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--av-text-muted)] mb-3.5">
                Market
              </p>
              <p className="text-xs text-[var(--av-text-secondary)] leading-relaxed">
                Designed for India (INR). Sample specifications are shown for early-stage demonstration.
              </p>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[var(--av-text-muted)]">
          <p>© {year} {BRAND_META.name}. All rights reserved.</p>
          <p className="font-mono tracking-[0.06em] uppercase">
            Cars · Motorcycles · Comparison · AI Advisor
          </p>
        </div>
      </Container>
    </footer>
  );
}
