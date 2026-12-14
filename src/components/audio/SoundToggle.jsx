import { cn } from '@/utils/cn';

export function SoundToggle({
  id,
  label,
  description = '',
  enabled = false,
  onToggle,
  icon: Icon = null,
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        {Icon && (
          <span
            className={cn(
              'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--av-radius-xs)] border',
              enabled
                ? 'border-red-500/40 bg-red-500/12 text-red-400'
                : 'border-[var(--av-border-subtle)] bg-[var(--av-bg-elevated)] text-[var(--av-text-muted)]'
            )}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0">
          <label
            htmlFor={id}
            className="block text-xs font-medium text-[var(--av-text-primary)] cursor-pointer truncate"
          >
            {label}
          </label>
          {description && (
            <p className="text-[11px] text-[var(--av-text-muted)] truncate">
              {description}
            </p>
          )}
        </div>
      </div>

      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label={`${label}: ${enabled ? 'On' : 'Off'}`}
        onClick={() => onToggle(!enabled)}
        className={cn(
          'inline-flex h-7 min-w-[54px] items-center justify-center rounded-full px-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] border transition-colors cursor-pointer shrink-0',
          enabled
            ? 'border-red-500/50 bg-[#dc2626] text-white'
            : 'border-[var(--av-border-default)] bg-[var(--av-bg-primary)] text-[var(--av-text-muted)] hover:text-[var(--av-text-primary)]'
        )}
      >
        {enabled ? 'ON' : 'OFF'}
      </button>
    </div>
  );
}
