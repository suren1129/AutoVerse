import { cn } from '@/utils/cn';

export function CalculatorSummaryCard({
  label,
  value,
  hint,
  accent = false,
  className,
}) {
  return (
    <div
      className={cn(
        'rounded-[var(--av-radius-sm)] border p-4',
        accent
          ? 'border-[var(--av-border-accent)] bg-[var(--av-accent-blue-soft)]/30'
          : 'border-[var(--av-border-subtle)] bg-[var(--av-bg-charcoal)]',
        className
      )}
    >
      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
        {label}
      </p>
      <p className="mt-1.5 font-mono text-lg sm:text-xl font-semibold text-[var(--av-text-primary)]">
        {value}
      </p>
      {hint && (
        <p className="mt-1 text-xs text-[var(--av-text-secondary)]">{hint}</p>
      )}
    </div>
  );
}
