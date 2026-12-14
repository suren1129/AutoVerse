import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/utils/cn';

/**
 * Accessible range pagination controls synced with URL ?page= query parameter.
 */
export function VehiclePagination({
  page = 1,
  totalPages = 1,
  totalCount = 0,
  pageSize = 9,
  loading = false,
  onPageChange,
  className,
}) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);
  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalCount);

  return (
    <nav
      aria-label="Vehicle catalog pagination"
      className={cn(
        'flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-[var(--av-border-subtle)]',
        className
      )}
    >
      <p className="font-mono text-[11px] text-[var(--av-text-muted)]">
        Page <span className="text-[var(--av-text-primary)]">{page}</span> of{' '}
        <span className="text-[var(--av-text-primary)]">{totalPages}</span> · Viewing{' '}
        {startItem}–{endItem} of {totalCount}
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={loading || page <= 1}
          aria-label="Previous page"
          className={cn(
            'inline-flex h-9 items-center gap-1 px-3 rounded-[var(--av-radius-sm)] border font-mono text-xs transition-colors',
            page <= 1 || loading
              ? 'border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] text-[var(--av-text-muted)] opacity-50 cursor-not-allowed'
              : 'border-[var(--av-border-default)] bg-[var(--av-bg-charcoal)] text-[var(--av-text-secondary)] hover:text-[var(--av-text-primary)] hover:border-[var(--av-border-accent)] cursor-pointer'
          )}
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Prev</span>
        </button>

        {pages.map((pageNum) => {
          const active = pageNum === page;
          return (
            <button
              key={pageNum}
              type="button"
              onClick={() => onPageChange(pageNum)}
              disabled={loading}
              aria-label={`Page ${pageNum}`}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'inline-flex h-9 min-w-9 items-center justify-center px-2.5 rounded-[var(--av-radius-sm)] border font-mono text-xs transition-colors cursor-pointer',
                active
                  ? 'border-[var(--av-border-accent)] bg-[var(--av-accent-blue-soft)] text-[var(--av-accent-ice)] font-semibold'
                  : 'border-[var(--av-border-subtle)] bg-[var(--av-bg-charcoal)] text-[var(--av-text-secondary)] hover:text-[var(--av-text-primary)] hover:border-[var(--av-border-default)]'
              )}
            >
              {pageNum}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={loading || page >= totalPages}
          aria-label="Next page"
          className={cn(
            'inline-flex h-9 items-center gap-1 px-3 rounded-[var(--av-radius-sm)] border font-mono text-xs transition-colors',
            page >= totalPages || loading
              ? 'border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] text-[var(--av-text-muted)] opacity-50 cursor-not-allowed'
              : 'border-[var(--av-border-default)] bg-[var(--av-bg-charcoal)] text-[var(--av-text-secondary)] hover:text-[var(--av-text-primary)] hover:border-[var(--av-border-accent)] cursor-pointer'
          )}
        >
          <span>Next</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
