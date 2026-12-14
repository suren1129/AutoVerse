import { cn } from '@/utils/cn';

export function VolumeControl({
  id,
  label,
  value = 75,
  onChange,
  disabled = false,
  className = '',
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <label
          htmlFor={id}
          className={cn(
            'font-mono uppercase tracking-[0.08em]',
            disabled ? 'text-[var(--av-text-muted)]' : 'text-[var(--av-text-secondary)]'
          )}
        >
          {label}
        </label>
        <span className="font-mono text-[var(--av-text-primary)] tabular-nums">
          {value}%
        </span>
      </div>

      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={1}
        value={value}
        disabled={disabled}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 rounded-full bg-[var(--av-bg-elevated)] accent-[#dc2626] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
      />
    </div>
  );
}
