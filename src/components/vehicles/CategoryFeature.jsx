import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { ImageReveal } from '@/components/common/ImageReveal';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/utils/cn';

/**
 * Editorial split showcase card for major automotive categories (Cars & Motorcycles).
 */
export function CategoryFeature({
  eyebrow,
  title,
  description,
  image,
  imageAlt,
  to,
  ctaLabel,
  accent = 'electric',
  index = 0,
  className,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.4, delay: index * 0.1 }}
    >
      <Link
        to={to}
        className={cn(
          'group relative block overflow-hidden rounded-[var(--av-radius-md)]',
          'bg-[var(--av-bg-charcoal)] border border-[var(--av-border-subtle)]',
          'hover:border-[var(--av-border-accent)] transition-colors duration-300',
          className
        )}
      >
        <ImageReveal
          src={image}
          alt={imageAlt}
          aspectClass="aspect-[16/10] sm:aspect-[16/10]"
        >
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--av-bg-void)] via-[var(--av-bg-void)]/55 to-transparent" />
        </ImageReveal>

        <div className="relative p-6 sm:p-7 -mt-14 sm:-mt-16 z-10">
          <Badge tone={accent} className="mb-3">
            {eyebrow}
          </Badge>

          <h3 className="font-display text-2xl sm:text-[1.75rem] font-semibold tracking-[-0.03em] text-[var(--av-text-primary)]">
            {title}
          </h3>

          <p className="mt-2.5 text-sm text-[var(--av-text-secondary)] leading-relaxed max-w-md">
            {description}
          </p>

          <div className="mt-5 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.08em] text-[var(--av-text-primary)] group-hover:text-[var(--av-accent-ice)] transition-colors">
            <span>{ctaLabel}</span>
            <ArrowUpRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
