import { ComparisonRow } from '@/components/compare/ComparisonRow';

export function ComparisonCategory({
  category,
  columnCount,
  highlightDifferences,
}) {
  return (
    <tbody className="border-t border-[var(--av-border-default)] first:border-t-0">
      <tr className="bg-[var(--av-bg-elevated)]/80 border-b border-[var(--av-border-subtle)]">
        <th
          scope="colgroup"
          colSpan={columnCount + 1}
          className="sticky left-0 z-10 px-4 py-3 text-left font-display text-xs font-semibold uppercase tracking-[0.12em] text-[var(--av-text-primary)]"
        >
          {category.title}
        </th>
      </tr>

      {category.rows.map((row) => (
        <ComparisonRow
          key={row.key}
          row={row}
          highlightDifferences={highlightDifferences}
        />
      ))}
    </tbody>
  );
}
