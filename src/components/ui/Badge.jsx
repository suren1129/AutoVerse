import { cn } from '@/utils/cn';

const TONE_CLASSES = {
  neutral:
    'bg-white/[0.04] text-[var(--av-text-secondary)] border-[var(--av-border-default)]',
  electric:
    'bg-[var(--av-accent-blue-soft)] text-[var(--av-accent-ice)] border-[var(--av-border-accent)]',
  violet:
    'bg-[var(--av-accent-violet-soft)] text-[#c4b5fd] border-[rgba(139,92,246,0.38)]',
  success:
    'bg-[rgba(16,185,129,0.12)] text-[#6ee7b7] border-[rgba(16,185,129,0.32)]',
};

export function Badge({ children, tone = 'neutral', className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 border rounded-[var(--av-radius-xs)]',
        'font-mono text-[11px] uppercase tracking-[0.08em] leading-none',
        TONE_CLASSES[tone] ?? TONE_CLASSES.neutral,
        className
      )}
    >
      {children}
    </span>
  );
}
