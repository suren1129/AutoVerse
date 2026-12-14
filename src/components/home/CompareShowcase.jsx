import { motion } from 'framer-motion';
import { ArrowRight, GitCompareArrows } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { Section } from '@/components/layout/Section';
import { SectionHeading } from '@/components/common/SectionHeading';
import { ImageReveal } from '@/components/common/ImageReveal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { COMPARE_PREVIEW } from '@/data/homeVehicles';
import { ROUTES } from '@/constants/navigation';

export function CompareShowcase() {
  const [leftVehicle, rightVehicle] = COMPARE_PREVIEW.vehicles;

  return (
    <Section className="border-b border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)]">
      <Container>
        <SectionHeading
          eyebrow="Comparison Intelligence"
          title="EVERY DETAIL. EVERY DIFFERENCE."
          description="Side-by-side specification clarity built to expose real differences across powertrain, performance, and ex-showroom value."
          action={
            <Button to={ROUTES.COMPARE} variant="primary">
              <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
              <span>Compare Vehicles</span>
            </Button>
          }
          className="mb-10 lg:mb-12"
        />

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.4 }}
          className="overflow-hidden rounded-[var(--av-radius-md)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-charcoal)]"
        >
          {/* Side-by-side vehicle preview headers */}
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--av-border-subtle)] border-b border-[var(--av-border-subtle)]">
            {[leftVehicle, rightVehicle].map((vehicle, idx) => (
              <div key={vehicle.id} className="group p-5 sm:p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
                      {vehicle.manufacturer}
                    </p>
                    <h3 className="mt-1 font-display text-xl font-semibold tracking-[-0.02em] text-[var(--av-text-primary)]">
                      {vehicle.name}
                    </h3>
                  </div>
                  <Badge tone={idx === 0 ? 'electric' : 'violet'}>
                    {vehicle.tag}
                  </Badge>
                </div>

                <ImageReveal
                  src={vehicle.image}
                  alt={vehicle.imageAlt}
                  aspectClass="aspect-[16/9]"
                  className="rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)]"
                />
              </div>
            ))}
          </div>

          {/* Specification preview rows */}
          <div className="divide-y divide-[var(--av-border-subtle)]">
            {COMPARE_PREVIEW.categories.map((row) => (
              <div
                key={row.category}
                className="grid grid-cols-1 md:grid-cols-12 items-center gap-2 md:gap-4 px-5 sm:px-6 py-4 bg-[var(--av-bg-charcoal)] hover:bg-white/[0.02] transition-colors"
              >
                <div className="md:col-span-4">
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
                    {row.category}
                  </p>
                  <p className="text-xs text-[var(--av-text-secondary)] mt-0.5">
                    {row.metric}
                  </p>
                </div>

                <div className="md:col-span-4 flex items-center justify-between md:justify-start gap-2 pt-1 md:pt-0">
                  <span className="text-xs text-[var(--av-text-muted)] md:hidden">
                    {leftVehicle.name}:
                  </span>
                  <span className="font-mono text-sm font-medium text-[var(--av-text-primary)]">
                    {row.leftValue}
                  </span>
                </div>

                <div className="md:col-span-4 flex items-center justify-between md:justify-start gap-2">
                  <span className="text-xs text-[var(--av-text-muted)] md:hidden">
                    {rightVehicle.name}:
                  </span>
                  <span className="font-mono text-sm font-medium text-[var(--av-accent-ice)]">
                    {row.rightValue}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 sm:px-6 py-4 bg-[var(--av-bg-elevated)] border-t border-[var(--av-border-subtle)]">
            <p className="text-xs text-[var(--av-text-secondary)]">
              Previewing sample spec comparison. Select any two or three models in the dedicated comparison workspace.
            </p>
            <Button to={ROUTES.COMPARE} variant="secondary" size="sm">
              <span>Compare Vehicles</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </motion.div>
      </Container>
    </Section>
  );
}
