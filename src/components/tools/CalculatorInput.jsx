import { useId } from 'react';
import { cn } from '@/utils/cn';

/**
 * Accessible controlled calculator input supporting numeric entry, optional
 * synchronized range slider, unit prefix/suffix, helper text, and error notice.
 */
export function CalculatorInput({
  label,
  value,
  onChange,
  type = 'number',
  min,
  max,
  step = 1,
  prefix,
  suffix,
  helperText,
  error,
  showSlider = false,
  sliderMin,
  sliderMax,
  sliderStep,
  disabled = false,
  className,
}) {
  const inputId = useId();
  const sMin = sliderMin ?? min ?? 0;
  const sMax = sliderMax ?? max ?? 100;
  const sStep = sliderStep ?? step ?? 1;

  const numericForSlider = Number.isFinite(Number(value))
    ? Math.min(sMax, Math.max(sMin, Number(value)))
    : sMin;

  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={inputId}
          className="block text-xs font-medium text-[var(--av-text-primary)]"
        >
          {label}
        </label>
        {helperText && (
          <span className="font-mono text-[10px] text-[var(--av-text-muted)]">
            {helperText}
          </span>
        )}
      </div>

      <div
        className={cn(
          'flex h-11 items-center rounded-[var(--av-radius-sm)] border bg-[var(--av-bg-primary)] transition-colors',
          error
            ? 'border-[var(--av-status-danger)]'
            : 'border-[var(--av-border-default)] focus-within:border-[var(--av-accent-blue-bright)]',
          disabled && 'opacity-50 pointer-events-none'
        )}
      >
        {prefix && (
          <span className="pl-3 pr-1.5 font-mono text-xs text-[var(--av-text-muted)] select-none">
            {prefix}
          </span>
        )}

        <input
          id={inputId}
          type={type}
          value={value}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            'h-full w-full bg-transparent font-mono text-sm text-[var(--av-text-primary)] placeholder:text-[var(--av-text-muted)] focus:outline-none',
            prefix ? 'pl-1' : 'pl-3',
            suffix ? 'pr-1' : 'pr-3'
          )}
        />

        {suffix && (
          <span className="pr-3 pl-1.5 font-mono text-xs text-[var(--av-text-muted)] select-none shrink-0">
            {suffix}
          </span>
        )}
      </div>

      {showSlider && (
        <input
          type="range"
          aria-label={`${label} slider`}
          min={sMin}
          max={sMax}
          step={sStep}
          value={numericForSlider}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className="w-full h-1.5 cursor-pointer accent-[#3b82f6] bg-[var(--av-bg-elevated)] rounded-full"
        />
      )}

      {error && (
        <p role="alert" className="text-xs text-[var(--av-status-danger)]">
          {error}
        </p>
      )}
    </div>
  );
}
