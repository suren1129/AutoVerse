import { Eye, Sparkles } from 'lucide-react';
import { cn } from '@/utils/cn';

/**
 * Toolbar controls for toggling difference highlighting and filtering
 * between all specifications vs only differing rows.
 */
export function DifferenceToggle({
  highlightDifferences,
  onToggleHighlight,
  showOnlyDifferences,
  onSetShowOnlyDifferences,
  totalSpecRows,
  differentSpecRows,
  canCompareMultiple,
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[var(--av-radius-md)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-charcoal)] px-4 py-3.5">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => onToggleHighlight((prev) => !prev)}
          aria-pressed={highlightDifferences}
          disabled={!canCompareMultiple}
          className={cn(
            'inline-flex items-center gap-2 px-3 py-1.5 rounded-[var(--av-radius-sm)] border text-xs font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed',
            highlightDifferences && canCompareMultiple
              ? 'bg-[var(--av-accent-blue-soft)] border-[var(--av-border-accent)] text-[var(--av-accent-ice)]'
              : 'bg-[var(--av-bg-primary)] border-[var(--av-border-subtle)] text-[var(--av-text-secondary)] hover:text-white'
          )}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Highlight Differences</span>
          <span className="font-mono text-[10px] uppercase">
            {highlightDifferences ? 'On' : 'Off'}
          </span>
        </button>

        {canCompareMultiple && (
          <span className="font-mono text-xs text-[var(--av-text-muted)]">
            {differentSpecRows} differing of {totalSpecRows} specifications
          </span>
        )}
      </div>

      <div
        role="group"
        aria-label="Specification visibility mode"
        className="inline-flex rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] p-1 self-start sm:self-auto"
      >
        <button
          type="button"
          onClick={() => onSetShowOnlyDifferences(false)}
          aria-pressed={!showOnlyDifferences}
          className={cn(
            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--av-radius-xs)] text-xs font-medium transition-colors cursor-pointer',
            !showOnlyDifferences
              ? 'bg-[var(--av-bg-elevated)] text-[var(--av-text-primary)] border border-[var(--av-border-default)]'
              : 'text-[var(--av-text-secondary)] hover:text-white'
          )}
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Show All Specifications</span>
        </button>

        <button
          type="button"
          onClick={() => onSetShowOnlyDifferences(true)}
          aria-pressed={showOnlyDifferences}
          disabled={!canCompareMultiple}
          className={cn(
            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--av-radius-xs)] text-xs font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed',
            showOnlyDifferences
              ? 'bg-[var(--av-accent-violet-soft)] text-[#ddd6fe] border border-[rgba(139,92,246,0.45)]'
              : 'text-[var(--av-text-secondary)] hover:text-white'
          )}
        >
          <span>Only Differences</span>
        </button>
      </div>
    </div>
  );
}
