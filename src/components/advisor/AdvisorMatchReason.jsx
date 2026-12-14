import { CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';

export function AdvisorMatchReason({
  categoryLabel,
  matchReason,
  compatibilityEstimate,
}) {
  return (
    <div className="rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] p-3.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {categoryLabel && <Badge tone="electric">{categoryLabel}</Badge>}
        {typeof compatibilityEstimate === 'number' && (
          <span
            title="Deterministic dataset compatibility estimate based on stated budget, category, fuel, and priority filters—not an AI confidence score."
            className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--av-text-muted)]"
          >
            Dataset Match ~{compatibilityEstimate}%
          </span>
        )}
      </div>

      <div className="flex items-start gap-2 text-xs text-[var(--av-text-secondary)] leading-relaxed">
        <CheckCircle2
          className="h-3.5 w-3.5 shrink-0 text-[var(--av-accent-blue-bright)] mt-0.5"
          aria-hidden="true"
        />
        <p>{matchReason}</p>
      </div>
    </div>
  );
}
