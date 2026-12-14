import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, ArrowRight, GitCompareArrows, Trash2, X } from 'lucide-react';
import { useCompare } from '@/hooks/useCompare';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/navigation';
import { formatINR } from '@/utils/formatters';

/**
 * Sticky comparison dock rendered for authenticated users when vehicles are
 * selected or when a selection constraint notice is triggered.
 */
export function CompareTray() {
  const { isAuthenticated } = useAuth();
  const {
    compareItems,
    compareCount,
    compareType,
    maxCompareItems,
    removeFromCompare,
    clearCompare,
    compareFeedback,
    dismissFeedback,
  } = useCompare();

  const { pathname } = useLocation();
  const isCompareRoute = pathname === ROUTES.COMPARE;
  const visible =
    isAuthenticated &&
    ((compareCount > 0 && !isCompareRoute) || Boolean(compareFeedback));

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.22 }}
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-5xl"
        >
          {compareFeedback && (
            <div
              role="alert"
              className="mb-2 flex items-center justify-between gap-3 rounded-[var(--av-radius-sm)] border border-[rgba(245,158,11,0.4)] bg-[#19140c]/95 px-4 py-2.5 text-xs text-[#fde68a] backdrop-blur-md shadow-[var(--av-shadow-md)]"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-[var(--av-status-warning)]" aria-hidden="true" />
                <span>{compareFeedback.message}</span>
              </div>
              <button
                type="button"
                onClick={dismissFeedback}
                aria-label="Dismiss notification"
                className="text-[#fde68a]/80 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {compareCount > 0 && !isCompareRoute && (
            <div className="rounded-[var(--av-radius-md)] border border-[var(--av-border-default)] bg-[var(--av-bg-glass-strong)] backdrop-blur-xl px-4 py-3.5 shadow-[var(--av-shadow-lg)]">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="inline-flex items-center gap-2 pr-2 border-r border-[var(--av-border-subtle)]">
                    <GitCompareArrows className="h-4 w-4 text-[var(--av-accent-blue-bright)]" aria-hidden="true" />
                    <span className="font-mono text-xs font-medium text-[var(--av-text-primary)]">
                      Compare ({compareCount}/{maxCompareItems})
                    </span>
                    <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
                      {compareType === 'bike' ? 'Motorcycles' : 'Cars'}
                    </span>
                  </div>

                  {compareItems.map((item) => (
                    <div
                      key={`${item.vehicleType}-${item.slug}`}
                      className="inline-flex items-center gap-2 rounded-[var(--av-radius-xs)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-elevated)] pl-2.5 pr-1.5 py-1 text-xs"
                    >
                      <span className="font-medium text-[var(--av-text-primary)] truncate max-w-[140px]">
                        {item.name}
                      </span>
                      <span className="hidden sm:inline font-mono text-[10px] text-[var(--av-text-muted)]">
                        {formatINR(item.price)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFromCompare(item.vehicleType, item.slug)}
                        aria-label={`Remove ${item.name} from comparison`}
                        className="inline-flex h-5 w-5 items-center justify-center rounded text-[var(--av-text-muted)] hover:text-white hover:bg-white/[0.06] cursor-pointer"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={clearCompare}
                    className="inline-flex h-9 items-center gap-1.5 px-3 rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] text-xs text-[var(--av-text-secondary)] hover:text-white hover:border-[var(--av-border-default)] transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Clear</span>
                  </button>

                  <Button to={ROUTES.COMPARE} variant="primary" size="sm">
                    <span>Go to Compare</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
