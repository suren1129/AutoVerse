import { cn } from '@/utils/cn';

/**
 * Centered max-width container following Inspo spacing discipline:
 * uses inline padding only so vertical section rhythm is never zeroed out.
 */
export function Container({ children, className, as: Component = 'div' }) {
  return (
    <Component
      className={cn('mx-auto w-full', className)}
      style={{
        maxWidth: 'var(--av-container-max)',
        paddingInline: 'var(--av-gutter-inline)',
      }}
    >
      {children}
    </Component>
  );
}
