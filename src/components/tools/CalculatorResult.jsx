import { Badge } from '@/components/ui/Badge';
import { cn } from '@/utils/cn';

/**
 * Primary readout card highlighting the headline calculated figure.
 */
export function CalculatorResult({
  eyebrow,
  value,
  sublabel,
  statusLabel,
  statusTone = 'electric',
  className,
}) {
  return (
    <div
      className={cn(
        'rounded-[var(--av-radius-md)] border border-[var(--av-border-accent)] bg-[var(--av-bg-charcoal)] p-6',
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--av-accent-ice)]">
          {eyebrow}
        </p>
        {statusLabel && <Badge tone={statusTone}>{statusLabel}</Badge>}
      </div>

      <p className="font-mono text-3xl sm:text-4xl font-semibold tracking-[-0.02em] text-[var(--av-text-primary)]">
        {value}
      </p>

      {sublabel && (
        <p className="mt-2 text-xs text-[var(--av-text-secondary)]">
          {sublabel}
        </p>
      )}
    </div>
  );
}
