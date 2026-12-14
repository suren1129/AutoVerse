import { cn } from '@/utils/cn';

/**
 * Vertical rhythm section wrapper using AutoVerse's modular spacing tokens.
 */
export function Section({ children, className, style, ...props }) {
  return (
    <section
      className={cn('relative w-full', className)}
      style={{
        paddingBlock: 'var(--av-section-rhythm)',
        ...style,
      }}
      {...props}
    >
      {children}
    </section>
  );
}
