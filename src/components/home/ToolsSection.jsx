import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Calculator, Compass, GitCompareArrows } from 'lucide-react';
import { Container } from '@/components/layout/Container';
import { Section } from '@/components/layout/Section';
import { SectionHeading } from '@/components/common/SectionHeading';
import { Badge } from '@/components/ui/Badge';
import { HOME_TOOLS } from '@/data/homeVehicles';

const TOOL_ICONS = {
  Calculator,
  GitCompareArrows,
  Compass,
};

export function ToolsSection() {
  return (
    <Section className="border-b border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)]">
      <Container>
        <SectionHeading
          eyebrow="Ownership Suite"
          title="SMARTER DECISIONS START HERE."
          description="Purpose-built financial and discovery instruments designed around Indian vehicle pricing, loans, and comparison workflows."
          className="mb-10 lg:mb-12"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6">
          {HOME_TOOLS.map((tool, index) => {
            const Icon = TOOL_ICONS[tool.iconName] ?? Calculator;

            return (
              <motion.div
                key={tool.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.35, delay: index * 0.08 }}
              >
                <Link
                  to={tool.to}
                  className="group flex h-full flex-col justify-between rounded-[var(--av-radius-md)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-charcoal)] p-6 hover:border-[var(--av-border-accent)] transition-colors duration-300"
                >
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--av-radius-sm)] bg-[var(--av-bg-elevated)] border border-[var(--av-border-default)] text-[var(--av-accent-blue-bright)] group-hover:border-[var(--av-border-accent)] transition-colors">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <Badge tone="neutral">{tool.badge}</Badge>
                    </div>

                    <h3 className="font-display text-xl font-semibold tracking-[-0.02em] text-[var(--av-text-primary)] group-hover:text-[var(--av-accent-ice)] transition-colors">
                      {tool.title}
                    </h3>

                    <p className="mt-2.5 text-sm text-[var(--av-text-secondary)] leading-relaxed">
                      {tool.description}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[var(--av-border-subtle)] inline-flex items-center gap-2 text-xs font-medium text-[var(--av-text-primary)] group-hover:text-[var(--av-accent-ice)] transition-colors">
                    <span>{tool.ctaLabel}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}
