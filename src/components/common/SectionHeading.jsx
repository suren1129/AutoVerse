import { motion } from 'framer-motion';
import { cn } from '@/utils/cn';
import { Badge } from '@/components/ui/Badge';

/**
 * Reusable editorial section header with eyebrow badge, Sora display title,
 * optional supporting lead copy, and optional right-aligned action slot.
 */
export function SectionHeading({
  eyebrow,
  title,
  description,
  tone = 'electric',
  align = 'left',
  action,
  className,
}) {
  const isCentered = align === 'center';

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.4 }}
      className={cn(
        'flex flex-col gap-5',
        isCentered
          ? 'items-center text-center mx-auto max-w-2xl'
          : 'md:flex-row md:items-end md:justify-between',
        className
      )}
    >
      <div className={cn(isCentered ? 'w-full' : 'max-w-2xl')}>
        {eyebrow && (
          <Badge tone={tone} className="mb-4">
            {eyebrow}
          </Badge>
        )}

        <h2 className="font-display text-2xl sm:text-3xl lg:text-[2.25rem] font-semibold tracking-[-0.03em] leading-[1.12] text-[var(--av-text-primary)]">
          {title}
        </h2>

        {description && (
          <p className="mt-3 text-sm sm:text-base text-[var(--av-text-secondary)] leading-relaxed">
            {description}
          </p>
        )}
      </div>

      {action && !isCentered && <div className="shrink-0">{action}</div>}
    </motion.div>
  );
}
