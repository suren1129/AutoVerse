import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Calculator,
  Fuel,
  Gauge,
  ReceiptIndianRupee,
  Wallet,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/utils/cn';

const ICON_MAP = {
  Calculator,
  ReceiptIndianRupee,
  Fuel,
  Gauge,
  Wallet,
};

export function ToolCard({ tool, index = 0, featured = false, className }) {
  const Icon = ICON_MAP[tool.iconName] ?? Calculator;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.32, delay: Math.min(index * 0.05, 0.2) }}
      className={className}
    >
      <Link
        to={tool.path}
        className={cn(
          'group flex h-full flex-col justify-between rounded-[var(--av-radius-md)] border p-6 transition-colors duration-300',
          featured
            ? 'bg-[var(--av-bg-elevated)] border-[var(--av-border-accent)] hover:border-[var(--av-accent-blue-bright)]'
            : 'bg-[var(--av-bg-charcoal)] border-[var(--av-border-subtle)] hover:border-[var(--av-border-accent)]'
        )}
      >
        <div>
          <div className="flex items-center justify-between gap-3 mb-5">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--av-radius-sm)] bg-[var(--av-bg-primary)] border border-[var(--av-border-default)] text-[var(--av-accent-blue-bright)] group-hover:border-[var(--av-border-accent)] transition-colors">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>

            <Badge tone={featured ? 'electric' : 'neutral'}>
              {tool.category}
            </Badge>
          </div>

          <h3 className="font-display text-lg sm:text-xl font-semibold tracking-[-0.02em] text-[var(--av-text-primary)] group-hover:text-[var(--av-accent-ice)] transition-colors">
            {tool.title}
          </h3>

          <p className="mt-2.5 text-sm text-[var(--av-text-secondary)] leading-relaxed">
            {tool.description}
          </p>

          {tool.highlights && (
            <ul className="mt-4 space-y-1.5 text-xs text-[var(--av-text-muted)]">
              {tool.highlights.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-[var(--av-accent-blue-bright)]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-6 pt-4 border-t border-[var(--av-border-subtle)] inline-flex items-center gap-2 text-xs font-medium text-[var(--av-text-primary)] group-hover:text-[var(--av-accent-ice)] transition-colors">
          <span>Open Calculator</span>
          <ArrowRight
            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </div>
      </Link>
    </motion.div>
  );
}
