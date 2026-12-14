import { Link } from 'react-router-dom';
import { cn } from '@/utils/cn';

const VARIANT_CLASSES = {
  primary:
    'bg-[var(--av-accent-blue)] text-white hover:bg-[var(--av-accent-blue-bright)] border border-transparent shadow-[var(--av-shadow-accent)]',
  secondary:
    'bg-[var(--av-bg-elevated)] text-[var(--av-text-primary)] border border-[var(--av-border-default)] hover:border-[var(--av-border-strong)] hover:bg-[var(--av-bg-surface-hover)]',
  ghost:
    'bg-transparent text-[var(--av-text-secondary)] border border-transparent hover:text-[var(--av-text-primary)] hover:bg-white/[0.04]',
};

const SIZE_CLASSES = {
  sm: 'h-9 px-3.5 text-xs',
  md: 'h-10 px-5 text-sm',
  lg: 'h-11 px-6 text-sm',
};

/**
 * Architectural AutoVerse button supporting native `<button>` or React Router `<Link>`.
 */
export function Button({
  children,
  to,
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ...props
}) {
  const classes = cn(
    'inline-flex items-center justify-center gap-2 font-medium tracking-[-0.01em]',
    'rounded-[var(--av-radius-sm)] transition-all duration-200 cursor-pointer',
    'disabled:opacity-50 disabled:pointer-events-none select-none',
    VARIANT_CLASSES[variant] ?? VARIANT_CLASSES.primary,
    SIZE_CLASSES[size] ?? SIZE_CLASSES.md,
    className
  );

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
}
