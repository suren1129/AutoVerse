import { motion } from 'framer-motion';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { Section } from '@/components/layout/Section';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/navigation';

const SAMPLE_SIGNALS = [
  'Budget calibrated in INR (On-Road & EMI)',
  'City vs highway driving split analysis',
  'EV range & charging infrastructure fit',
  'Two-wheeler & four-wheeler shortlisting',
];

export function AdvisorSection() {
  return (
    <Section className="relative overflow-hidden border-b border-[var(--av-border-subtle)] bg-[var(--av-bg-void)]">
      {/* Subtle restrained radial backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 65% 55% at 80% 45%, rgba(124, 58, 237, 0.11), rgba(37, 99, 235, 0.06) 45%, transparent 75%)',
        }}
      />

      <Container className="relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-7"
          >
            <Badge tone="violet" className="mb-5">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>AI Automotive Intelligence</span>
            </Badge>

            <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-[-0.03em] leading-[1.08] text-[var(--av-text-primary)]">
              MEET YOUR NEXT AUTOMOTIVE EXPERT.
            </h2>

            <p className="mt-4 text-base sm:text-lg text-[var(--av-text-secondary)] leading-relaxed max-w-xl">
              Tell us what you need. Discover the machine that fits your lifestyle,
              budget and ambitions.
            </p>

            <ul className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[var(--av-text-secondary)]">
              {SAMPLE_SIGNALS.map((signal) => (
                <li key={signal} className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--av-accent-blue-soft)] text-[var(--av-accent-blue-bright)]">
                    <Check className="h-2.5 w-2.5" aria-hidden="true" />
                  </span>
                  <span>{signal}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8">
              <Button to={ROUTES.ADVISOR} variant="primary" size="lg">
                <span>Explore AI Advisor</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </motion.div>

          {/* AI-inspired dark telemetry preview card (presentational only) */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="rounded-[var(--av-radius-md)] border border-[var(--av-border-default)] bg-[var(--av-bg-charcoal)]/90 backdrop-blur-md p-6 shadow-[var(--av-shadow-lg)]">
              <div className="flex items-center justify-between pb-4 border-b border-[var(--av-border-subtle)]">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
                  Advisor Preview · Brief Intake
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#c4b5fd]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--av-accent-violet-bright)]" />
                  Upcoming
                </span>
              </div>

              <div className="mt-5 space-y-4">
                <div className="rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-text-muted)] mb-1.5">
                    Example Buyer Prompt
                  </p>
                  <p className="text-sm text-[var(--av-text-primary)] leading-relaxed">
                    &ldquo;Looking for a long-range electric SUV under ₹25 Lakh for
                    Bengaluru weekday commutes and monthly highway trips.&rdquo;
                  </p>
                </div>

                <div className="rounded-[var(--av-radius-sm)] border border-[rgba(59,130,246,0.28)] bg-[var(--av-accent-blue-soft)]/45 p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-accent-ice)] mb-2.5">
                    Evaluation Axes
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {['Real-World Range', 'DC Fast Charge', 'Ground Clearance', '5-Yr TCO'].map(
                      (axis) => (
                        <span
                          key={axis}
                          className="px-2.5 py-1 rounded-[var(--av-radius-xs)] bg-[var(--av-bg-void)]/75 border border-[var(--av-border-subtle)] font-mono text-[11px] text-[var(--av-text-secondary)]"
                        >
                          {axis}
                        </span>
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </Container>
    </Section>
  );
}
