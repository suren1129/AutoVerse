import { AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { BrandMark } from '@/components/common/BrandMark';
import { MOTION_EASING } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/constants/navigation';

const DEFAULT_HIGHLIGHTS = [
  'Synced Wishlist & Saved Comparisons across devices',
  'Personalized AI Advisor preferences & vehicle matching',
  'Secure account session backed by Supabase Row Level Security',
];

/**
 * Editorial split-screen authentication shell matching AutoVerse dark styling.
 * Desktop: cinematic automotive visual left + focused dark glass form panel right.
 * Mobile: compact hero header top + accessible form panel below.
 */
export function AuthShell({
  eyebrow = 'AutoVerse Access',
  headline = 'YOUR NEXT DRIVE STARTS HERE.',
  description = 'Sign in to access your saved shortlist, cross-device vehicle comparisons, and personalized Indian automotive insights.',
  image = '/images/hero-supercar.jpg',
  imageAlt = 'Sleek dark performance car photographed in a dramatic automotive studio',
  highlights = DEFAULT_HIGHLIGHTS,
  formBadge = 'Account Portal',
  formTitle,
  formSubtitle,
  children,
}) {
  const { isConfigured } = useAuth();

  return (
    <div className="bg-[var(--av-bg-void)] min-h-[calc(100svh-var(--av-navbar-height))] overflow-x-hidden">
      <div className="mx-auto max-w-[1440px] grid grid-cols-1 lg:grid-cols-12 min-h-[calc(100svh-var(--av-navbar-height))]">
        {/* Editorial Automotive Visual Panel */}
        <section
          aria-label="AutoVerse editorial showcase"
          className="relative lg:col-span-6 xl:col-span-7 overflow-hidden border-b lg:border-b-0 lg:border-r border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] flex flex-col justify-between"
        >
          <img
            src={image}
            alt={imageAlt}
            loading="eager"
            decoding="sync"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
          />

          {/* Layered atmospheric gradients for clean typography contrast */}
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#06070a] via-[#06070a]/70 to-[#06070a]/45"
            aria-hidden="true"
          />
          <div
            className="hidden lg:block absolute inset-0 bg-gradient-to-r from-[#06070a]/80 via-transparent to-[#06070a]/75"
            aria-hidden="true"
          />

          <div className="relative z-10 p-6 sm:p-10 lg:p-12 xl:p-14 flex flex-col justify-between h-full gap-8">
            <div className="flex items-center justify-between gap-4">
              <Badge tone="electric">{eyebrow}</Badge>
              <Link
                to={ROUTES.HOME}
                className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--av-text-secondary)] hover:text-white transition-colors"
              >
                ← Back to Home
              </Link>
            </div>

            <div className="max-w-xl py-2 lg:py-8">
              <div className="mb-4 hidden sm:inline-block">
                <BrandMark showTag={false} />
              </div>
              <h2 className="font-display text-2xl sm:text-4xl xl:text-[2.75rem] font-semibold tracking-[-0.03em] leading-[1.06] text-white">
                {headline}
              </h2>
              <p className="mt-3 sm:mt-4 text-sm sm:text-base text-[var(--av-text-secondary)] leading-relaxed max-w-lg">
                {description}
              </p>

              <ul className="mt-6 hidden md:grid gap-2.5 text-xs text-[var(--av-text-secondary)]">
                {highlights.map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-[var(--av-accent-blue-bright)]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="hidden lg:flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
              <ShieldCheck
                className="h-4 w-4 text-[var(--av-accent-blue-bright)]"
                aria-hidden="true"
              />
              <span>Encrypted Session · Supabase Authentication</span>
            </div>
          </div>
        </section>

        {/* Focused Authentication Form Column */}
        <section className="lg:col-span-6 xl:col-span-5 flex items-center justify-center px-4 py-10 sm:px-8 sm:py-12 lg:px-10 xl:px-14 bg-[var(--av-bg-void)]">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: MOTION_EASING }}
            className="w-full max-w-md"
          >
            <div className="av-surface-panel p-6 sm:p-8 shadow-[var(--av-shadow-lg)]">
              <div className="mb-6">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--av-accent-ice)] mb-1.5">
                  {formBadge}
                </p>
                <h1 className="font-display text-2xl sm:text-[1.75rem] font-semibold tracking-[-0.025em] text-[var(--av-text-primary)]">
                  {formTitle}
                </h1>
                {formSubtitle && (
                  <p className="mt-1.5 text-xs sm:text-sm text-[var(--av-text-secondary)] leading-relaxed">
                    {formSubtitle}
                  </p>
                )}
              </div>

              {!isConfigured && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-2.5 rounded-[var(--av-radius-sm)] border border-[rgba(245,158,11,0.38)] bg-[#19140c] p-3 text-xs text-[#fde68a]"
                >
                  <AlertCircle
                    className="h-4 w-4 shrink-0 text-[var(--av-status-warning)] mt-0.5"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-medium">Authentication Unavailable</p>
                    <p className="mt-0.5 opacity-85">
                      Supabase environment variables are not configured for this environment.
                    </p>
                  </div>
                </div>
              )}

              {children}
            </div>
          </motion.div>
        </section>
      </div>
    </div>
  );
}
