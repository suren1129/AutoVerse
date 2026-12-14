import { MISSING_SPEC_LABEL } from '@/utils/comparisonUtils';
import { cn } from '@/utils/cn';

/**
 * Single specification comparison row across 1–3 vehicle columns.
 * Uses sticky specification labels for horizontal mobile scrolling and
 * restrained blue/violet emphasis when highlightDifferences is active.
 */
export function ComparisonRow({ row, highlightDifferences = true }) {
  const emphasize = highlightDifferences && row.isDifferent;

  return (
    <tr
      className={cn(
        'border-b border-[var(--av-border-subtle)] last:border-b-0 transition-colors',
        emphasize ? 'bg-[rgba(37,99,235,0.045)]' : 'hover:bg-white/[0.015]'
      )}
    >
      <th
        scope="row"
        className={cn(
          'sticky left-0 z-10 min-w-[155px] sm:min-w-[210px] px-4 py-3.5 text-left align-top',
          'border-r border-[var(--av-border-subtle)] font-mono text-[11px] uppercase tracking-[0.08em]',
          emphasize
            ? 'bg-[#0e1424] text-[var(--av-accent-ice)]'
            : 'bg-[var(--av-bg-charcoal)] text-[var(--av-text-muted)]'
        )}
      >
        <div className="flex items-center gap-2">
          <span>{row.label}</span>
          {emphasize && (
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--av-accent-blue-bright)]"
              title="Values differ across selection"
            />
          )}
        </div>
      </th>

      {row.values.map((val, idx) => {
        const isMissing = val === MISSING_SPEC_LABEL;
        return (
          <td
            key={`${row.key}-${idx}`}
            className={cn(
              'min-w-[200px] px-4 py-3.5 align-top font-mono text-xs sm:text-[13px] leading-relaxed',
              isMissing
                ? 'text-[var(--av-text-muted)] italic'
                : emphasize
                  ? 'text-[var(--av-text-primary)] font-medium'
                  : 'text-[var(--av-text-secondary)]'
            )}
          >
            {val}
          </td>
        );
      })}
    </tr>
  );
}
