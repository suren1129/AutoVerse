import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronRight, Info, RotateCcw } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CalculatorNavigation } from '@/components/tools/CalculatorNavigation';
import { ROUTES } from '@/constants/navigation';

/**
 * Shared responsive shell for every AutoVerse financial & ownership calculator.
 */
export function CalculatorLayout({
  toolId,
  eyebrow,
  title,
  description,
  onReset,
  disclaimer,
  inputsPanel,
  resultsPanel,
}) {
  return (
    <div className="bg-[var(--av-bg-void)] pb-24">
      <section className="border-b border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] av-ambient-backdrop">
        <Container className="py-10 sm:py-12">
          <nav
            aria-label="Breadcrumb"
            className="mb-5 flex flex-wrap items-center gap-2 text-xs text-[var(--av-text-muted)]"
          >
            <Link
              to={ROUTES.HOME}
              className="hover:text-[var(--av-text-primary)] transition-colors"
            >
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <Link
              to={ROUTES.TOOLS}
              className="hover:text-[var(--av-text-primary)] transition-colors"
            >
              Tools
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-[var(--av-text-primary)] font-medium">
              {title}
            </span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
            <div className="max-w-2xl">
              <Badge tone="electric" className="mb-3.5">
                {eyebrow}
              </Badge>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.03em] leading-[1.08] text-[var(--av-text-primary)]">
                {title}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[var(--av-text-secondary)] leading-relaxed">
                {description}
              </p>
            </div>

            {onReset && (
              <Button
                type="button"
                onClick={onReset}
                variant="secondary"
                size="sm"
                className="shrink-0 self-start sm:self-auto"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Defaults</span>
              </Button>
            )}
          </div>
        </Container>
      </section>

      <Container className="pt-8 lg:pt-10 space-y-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-start"
        >
          <section
            aria-label="Calculator inputs"
            className="lg:col-span-5 av-surface-panel p-5 sm:p-6 space-y-5"
          >
            {inputsPanel}
          </section>

          <section
            aria-label="Calculator results"
            className="lg:col-span-7 space-y-5"
          >
            {resultsPanel}
          </section>
        </motion.div>

        {disclaimer && (
          <div className="flex items-start gap-2.5 rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-charcoal)] p-4 text-xs text-[var(--av-text-muted)] leading-relaxed">
            <Info
              className="h-4 w-4 shrink-0 text-[var(--av-accent-blue-bright)] mt-0.5"
              aria-hidden="true"
            />
            <p>{disclaimer}</p>
          </div>
        )}

        <CalculatorNavigation currentToolId={toolId} />
      </Container>
    </div>
  );
}
