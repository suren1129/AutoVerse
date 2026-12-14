import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Calculator, ChevronRight, Clock, Sparkles } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ToolCard } from '@/components/tools';
import { TOOLS_CATALOG, TOOL_ROUTES } from '@/data/tools';
import { getRecentToolIds } from '@/hooks/useCalculator';
import { ROUTES } from '@/constants/navigation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function ToolsPage() {
  useDocumentTitle('Automotive Tools & Calculators', {
    description:
      'Plan your vehicle purchase with AutoVerse INR calculators: EMI, On-Road Price Estimator, Fuel Expense, Total Ownership Cost, and Affordability.',
    canonicalPath: '/tools',
  });

  const recentTools = useMemo(() => {
    const ids = getRecentToolIds();
    return ids
      .map((id) => TOOLS_CATALOG.find((tool) => tool.id === id))
      .filter(Boolean);
  }, []);

  const featuredTool = TOOLS_CATALOG.find((t) => t.featured) ?? TOOLS_CATALOG[0];

  return (
    <div className="bg-[var(--av-bg-void)] pb-24">
      {/* Hero Header */}
      <section className="border-b border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] av-ambient-backdrop">
        <Container className="py-12 sm:py-16">
          <nav
            aria-label="Breadcrumb"
            className="mb-5 flex items-center gap-2 text-xs text-[var(--av-text-muted)]"
          >
            <Link
              to={ROUTES.HOME}
              className="hover:text-[var(--av-text-primary)] transition-colors"
            >
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-[var(--av-text-primary)] font-medium">
              Tools
            </span>
          </nav>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end"
          >
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2.5 mb-4">
                <Badge tone="electric">Ownership Suite · INR</Badge>
                <Badge tone="neutral">{TOOLS_CATALOG.length} Calculators</Badge>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.85rem] font-semibold tracking-[-0.03em] leading-[1.06] text-[var(--av-text-primary)]">
                MAKE EVERY DRIVE A SMARTER DECISION.
              </h1>

              <p className="mt-4 text-sm sm:text-base text-[var(--av-text-secondary)] max-w-2xl leading-relaxed">
                Plan vehicle loans, estimate on-road purchase outlays, project daily and
                annual fuel costs, and evaluate multi-year ownership affordability in
                Indian Rupees—for both cars and motorcycles.
              </p>
            </div>

            {/* Featured Calculator Spotlight */}
            <div className="lg:col-span-5">
              <div className="rounded-[var(--av-radius-md)] border border-[var(--av-border-accent)] bg-[var(--av-bg-charcoal)] p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-accent-ice)]">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>Featured Calculator</span>
                  </span>
                  <Badge tone="electric">{featuredTool.category}</Badge>
                </div>

                <h2 className="font-display text-lg font-semibold text-[var(--av-text-primary)]">
                  {featuredTool.title}
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm text-[var(--av-text-secondary)] leading-relaxed">
                  {featuredTool.description}
                </p>

                <div className="mt-5">
                  <Button to={TOOL_ROUTES.EMI} variant="primary" size="sm">
                    <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open EMI Calculator</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        </Container>
      </section>

      <Container className="pt-10 lg:pt-12 space-y-12">
        {/* Recently Used Tools (from localStorage) */}
        {recentTools.length > 0 && (
          <section aria-label="Recently used calculators">
            <div className="flex items-center gap-2 mb-4">
              <Clock
                className="h-4 w-4 text-[var(--av-accent-violet-bright)]"
                aria-hidden="true"
              />
              <h2 className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--av-text-secondary)]">
                Recently Used
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {recentTools.map((tool) => (
                <Link
                  key={tool.id}
                  to={tool.path}
                  className="group flex items-center justify-between gap-3 rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-charcoal)] px-4 py-3 hover:border-[var(--av-border-accent)] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
                      {tool.category}
                    </p>
                    <p className="truncate font-display text-sm font-semibold text-[var(--av-text-primary)] group-hover:text-[var(--av-accent-ice)]">
                      {tool.shortTitle}
                    </p>
                  </div>
                  <ArrowRight
                    className="h-3.5 w-3.5 shrink-0 text-[var(--av-text-muted)] group-hover:text-[var(--av-accent-ice)]"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* All Calculators Grid */}
        <section aria-labelledby="all-calculators-heading">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--av-text-muted)] mb-1.5">
                Financial &amp; Ownership Suite
              </p>
              <h2
                id="all-calculators-heading"
                className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[var(--av-text-primary)]"
              >
                All Automotive Calculators
              </h2>
            </div>

            <div className="flex flex-wrap gap-3 text-xs">
              <Link
                to={ROUTES.CARS}
                className="text-[var(--av-text-secondary)] hover:text-white transition-colors"
              >
                Explore Cars →
              </Link>
              <Link
                to={ROUTES.BIKES}
                className="text-[var(--av-text-secondary)] hover:text-white transition-colors"
              >
                Explore Bikes →
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6">
            {TOOLS_CATALOG.map((tool, index) => (
              <ToolCard
                key={tool.id}
                tool={tool}
                index={index}
                featured={tool.featured}
              />
            ))}
          </div>
        </section>

        <p className="font-mono text-[11px] text-[var(--av-text-muted)]">
          All calculations run locally in your browser using editable assumptions. Results are planning estimates and do not constitute official bank quotes, RTO tax assessments, or dealer invoices.
        </p>
      </Container>
    </div>
  );
}

export default ToolsPage;
