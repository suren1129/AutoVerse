import { m } from 'motion/react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { Badge } from '@/components/ui/Badge';

const PROVIDER_LABELS = {
  nvidia: 'NVIDIA Nemotron',
  gemini: 'Google Gemini',
};

export function AdvisorConversationHeader({
  apiStatus,
  messageCount,
  onClearConversation,
  isLoading,
}) {
  const prefersReducedMotion = useReducedMotion();
  const modeTone =
    apiStatus?.mode === 'live'
      ? 'success'
      : apiStatus?.mode === 'demo'
        ? 'violet'
        : 'neutral';

  const providerLabel =
    PROVIDER_LABELS[String(apiStatus?.provider || '').toLowerCase()] ||
    'AI Provider';

  const modeLabel =
    apiStatus?.mode === 'live'
      ? `${providerLabel} Connected${apiStatus.model ? ` · ${apiStatus.model}` : ''}`
      : apiStatus?.mode === 'demo'
        ? 'Local Grounded Demo Mode'
        : 'API Status Checking';

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)]">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="inline-flex items-center gap-2 font-display text-xs font-semibold uppercase tracking-[0.08em] text-[var(--av-text-primary)]">
          <span className="relative inline-flex h-2.5 w-2.5 items-center justify-center" aria-hidden="true">
            {isLoading && !prefersReducedMotion && (
              <m.span
                animate={{ scale: [1, 1.8, 1], opacity: [0.7, 0, 0.7] }}
                transition={{ duration: 1.3, repeat: Infinity }}
                className="absolute inset-0 rounded-full bg-red-500"
              />
            )}
            <span
              className={`h-2 w-2 rounded-full ${
                isLoading
                  ? 'bg-red-500'
                  : apiStatus?.mode === 'live'
                    ? 'bg-emerald-400'
                    : 'bg-[var(--av-accent-blue-bright)]'
              }`}
            />
          </span>
          <Sparkles className="h-3.5 w-3.5 text-[var(--av-accent-blue-bright)]" aria-hidden="true" />
          <span>Consultation Session</span>
        </span>
        <Badge tone={modeTone}>{modeLabel}</Badge>
      </div>

      {messageCount > 0 && (
        <button
          type="button"
          onClick={onClearConversation}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--av-radius-xs)] border border-[var(--av-border-subtle)] text-xs text-[var(--av-text-secondary)] hover:text-white hover:border-[var(--av-border-default)] disabled:opacity-45 cursor-pointer transition-colors"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          <span>Clear Conversation</span>
        </button>
      )}
    </div>
  );
}
