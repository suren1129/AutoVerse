import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { Section } from '@/components/layout/Section';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/navigation';

export function FinalCTASection() {
  return (
    <Section className="relative overflow-hidden bg-[var(--av-bg-void)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 70% 60% at 50% 100%, rgba(37, 99, 235, 0.12), rgba(124, 58, 237, 0.05) 50%, transparent 75%)',
        }}
      />

      <Container className="relative">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.4 }}
          className="mx-auto max-w-3xl text-center"
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--av-accent-ice)] mb-4">
            AutoVerse · India
          </p>

          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-[-0.03em] leading-[1.08] text-[var(--av-text-primary)]">
            YOUR NEXT JOURNEY STARTS HERE.
          </h2>

          <p className="mt-4 text-base sm:text-lg text-[var(--av-text-secondary)]">
            Explore the machines that move you.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Button to={ROUTES.CARS} variant="primary" size="lg">
              <span>Discover AutoVerse</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>

            <Button to={ROUTES.BIKES} variant="secondary" size="lg">
              <span>Explore Motorcycles</span>
            </Button>
          </div>
        </motion.div>
      </Container>
    </Section>
  );
}
