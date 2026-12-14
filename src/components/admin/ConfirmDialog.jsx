import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';

/**
 * Accessible confirmation dialog for destructive, archive, suspension, or email send actions.
 */
export function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !loading) onCancel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, loading, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={() => !loading && onCancel()}
        aria-hidden="true"
      />

      <div className="relative w-full max-w-md rounded-[var(--av-radius-md)] border border-[var(--av-border-default)] bg-[var(--av-bg-charcoal)] p-6 shadow-[var(--av-shadow-lg)]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span
              className={
                tone === 'danger'
                  ? 'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--av-radius-sm)] bg-[rgba(239,68,68,0.12)] border border-[rgba(239,68,68,0.3)] text-[var(--av-status-danger)]'
                  : 'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--av-radius-sm)] bg-[var(--av-accent-blue-soft)] border border-[var(--av-border-accent)] text-[var(--av-accent-ice)]'
              }
            >
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="confirm-dialog-title"
                className="font-display text-lg font-semibold text-[var(--av-text-primary)]"
              >
                {title}
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-[var(--av-text-secondary)] leading-relaxed">
                {description}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            aria-label="Close dialog"
            className="text-[var(--av-text-muted)] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={loading}
            onClick={onCancel}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={loading}
            onClick={onConfirm}
            className={
              tone === 'danger'
                ? 'bg-rose-600 hover:bg-rose-500 border-rose-500'
                : ''
            }
          >
            {loading ? 'Processing...' : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
