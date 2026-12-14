import { Link } from 'react-router-dom';
import { ArrowRight, Calculator, Fuel, Gauge, ReceiptIndianRupee, Wallet } from 'lucide-react';
import { TOOLS_CATALOG } from '@/data/tools';

const TOOL_ICON_MAP = {
  Calculator,
  ReceiptIndianRupee,
  Fuel,
  Gauge,
  Wallet,
};

/**
 * Strip of related calculators allowing effortless switching between tools.
 */
export function CalculatorNavigation({ currentToolId }) {
  const related = TOOLS_CATALOG.filter((tool) => tool.id !== currentToolId);

  return (
    <section
      aria-label="Other automotive calculators"
      className="pt-8 border-t border-[var(--av-border-subtle)]"
    >
      <div className="mb-5 flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-[var(--av-text-primary)]">
          More Ownership Calculators
        </h2>
        <span className="font-mono text-xs text-[var(--av-text-muted)]">
          AutoVerse Tools
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {related.map((tool) => {
          const Icon = TOOL_ICON_MAP[tool.iconName] ?? Calculator;
          return (
            <Link
              key={tool.id}
              to={tool.path}
              className="group flex flex-col justify-between rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-charcoal)] p-4 hover:border-[var(--av-border-accent)] transition-colors"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--av-radius-xs)] bg-[var(--av-bg-elevated)] border border-[var(--av-border-default)] text-[var(--av-accent-blue-bright)]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
                    {tool.category}
                  </span>
                </div>
                <p className="font-display text-sm font-semibold text-[var(--av-text-primary)] group-hover:text-[var(--av-accent-ice)] transition-colors">
                  {tool.shortTitle}
                </p>
              </div>

              <div className="mt-3 inline-flex items-center gap-1 text-xs text-[var(--av-text-secondary)] group-hover:text-white">
                <span>Open</span>
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
