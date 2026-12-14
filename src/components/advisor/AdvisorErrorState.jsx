import { AlertTriangle, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export function AdvisorErrorState({ errorMessage, onRetry, isLoading }) {
  if (!errorMessage) return null;

  return (
    <div
      role="alert"
      className="rounded-[var(--av-radius-sm)] border border-[rgba(239,68,68,0.38)] bg-[rgba(239,68,68,0.08)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[#fecaca]">
        <AlertTriangle
          className="h-4 w-4 shrink-0 text-[var(--av-status-danger)] mt-0.5"
          aria-hidden="true"
        />
        <p>{errorMessage}</p>
      </div>

      {onRetry && (
        <Button
          type="button"
          onClick={onRetry}
          disabled={isLoading}
          variant="secondary"
          size="sm"
          className="shrink-0 self-start sm:self-auto"
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Retry</span>
        </Button>
      )}
    </div>
  );
}
