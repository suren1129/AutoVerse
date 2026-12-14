import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { ImageReveal } from '@/components/common/ImageReveal';
import { formatINR } from '@/utils/formatters';
import { ROUTES } from '@/constants/navigation';
import { cn } from '@/utils/cn';

/**
 * Compact ranked vehicle card used in the "What's Moving the Market" trending strip.
 */
export function TrendingVehicleCard({ vehicle, index = 0, className }) {
  const slug = vehicle.slug || vehicle.id;
  const detailRoute =
    vehicle.type === 'bike'
      ? `${ROUTES.BIKES}/${slug}`
      : `${ROUTES.CARS}/${slug}`;

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.32, delay: Math.min(index * 0.05, 0.25) }}
      className={cn(
        'group flex flex-col overflow-hidden rounded-[var(--av-radius-md)]',
        'bg-[var(--av-bg-charcoal)] border border-[var(--av-border-subtle)]',
        'hover:border-[var(--av-border-default)] transition-colors duration-300',
        className
      )}
    >
      <Link to={detailRoute} className="block focus-visible:outline-none">
        <ImageReveal
          src={vehicle.image}
          alt={vehicle.imageAlt}
          aspectClass="aspect-[16/10]"
          className="border-b border-[var(--av-border-subtle)]"
        >
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--av-bg-void)]/75 via-transparent to-transparent" />
          <div className="absolute top-3 left-3 flex items-center gap-2">
            <span className="inline-flex h-7 items-center px-2.5 rounded-[var(--av-radius-xs)] bg-[var(--av-bg-glass-strong)] border border-[var(--av-border-default)] font-mono text-xs font-medium text-[var(--av-text-primary)]">
              #{String(vehicle.rank).padStart(2, '0')}
            </span>
          </div>
          <span className="absolute top-3 right-3 font-mono text-[10px] uppercase tracking-[0.12em] px-2 py-1 rounded-[var(--av-radius-xs)] bg-[var(--av-bg-glass-strong)] text-[var(--av-text-secondary)] border border-[var(--av-border-subtle)]">
            {vehicle.type === 'bike' ? 'Two-Wheeler' : 'Four-Wheeler'}
          </span>
        </ImageReveal>

        <div className="p-4 sm:p-5 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
              {vehicle.manufacturer}
            </p>
            <h3 className="mt-1 truncate font-display text-base font-semibold tracking-[-0.02em] text-[var(--av-text-primary)] group-hover:text-[var(--av-accent-ice)] transition-colors">
              {vehicle.name}
            </h3>
            <p className="mt-1.5 font-mono text-xs text-[var(--av-text-secondary)]">
              From {formatINR(vehicle.startingPriceInr)}
            </p>
          </div>

          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] text-[var(--av-text-secondary)] group-hover:border-[var(--av-border-accent)] group-hover:text-[var(--av-accent-ice)] transition-colors">
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
      </Link>
    </motion.article>
  );
}
