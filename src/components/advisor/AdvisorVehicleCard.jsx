import { Link } from 'react-router-dom';
import { m } from 'motion/react';
import { ArrowUpRight, Check, GitCompareArrows, Heart } from 'lucide-react';
import { ImageReveal } from '@/components/common/ImageReveal';
import { Badge } from '@/components/ui/Badge';
import { AdvisorMatchReason } from '@/components/advisor/AdvisorMatchReason';
import { useAudio } from '@/hooks/useAudio';
import { useCompare } from '@/hooks/useCompare';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useWishlist } from '@/hooks/useWishlist';
import { AV_EASING } from '@/lib/motion/transitions';
import { formatINR } from '@/utils/formatters';
import { ROUTES } from '@/constants/navigation';
import { cn } from '@/utils/cn';

/**
 * Grounded recommendation vehicle card integrated with AutoVerse's
 * VehicleDetailsPage, WishlistContext, and CompareContext.
 */
export function AdvisorVehicleCard({ recommendation }) {
  const { vehicle, categoryLabel, matchReason, compatibilityEstimate } =
    recommendation;

  const detailRoute =
    vehicle.vehicleType === 'bike'
      ? `${ROUTES.BIKES}/${vehicle.slug}`
      : `${ROUTES.CARS}/${vehicle.slug}`;

  const { isWishlisted, toggleWishlist } = useWishlist();
  const { isInCompare, toggleCompare } = useCompare();
  const { playSound } = useAudio();
  const prefersReducedMotion = useReducedMotion();

  const saved = isWishlisted(vehicle.vehicleType, vehicle.slug);
  const compared = isInCompare(vehicle.vehicleType, vehicle.slug);

  const specs = vehicle.specifications ?? {};

  return (
    <m.article
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0.01 : 0.28, ease: AV_EASING }}
      className="group flex flex-col overflow-hidden rounded-[var(--av-radius-md)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-charcoal)] hover:border-red-500/45 transition-colors"
    >
      <div className="relative">
        <Link to={detailRoute} onClick={() => playSound('uiClick')} className="block focus-visible:outline-none">
          <ImageReveal
            src={vehicle.image}
            alt={vehicle.imageAlt}
            aspectClass="aspect-[16/10]"
            className="border-b border-[var(--av-border-subtle)]"
          >
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--av-bg-charcoal)]/80 via-transparent to-transparent" />
            <div className="absolute top-3 left-3 flex items-center gap-2">
              <Badge tone={vehicle.vehicleType === 'bike' ? 'violet' : 'electric'}>
                {vehicle.category}
              </Badge>
            </div>
            <span className="absolute bottom-2.5 right-3 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
              Sample Record
            </span>
          </ImageReveal>
        </Link>

        <button
          type="button"
          onClick={() => {
            playSound(saved ? 'uiClick' : 'wishlistSuccess');
            toggleWishlist(vehicle);
          }}
          aria-label={
            saved
              ? `Remove ${vehicle.name} from wishlist`
              : `Save ${vehicle.name} to wishlist`
          }
          aria-pressed={saved}
          className={cn(
            'absolute top-3 right-3 z-10 inline-flex h-8 w-8 items-center justify-center rounded-[var(--av-radius-sm)] border backdrop-blur-md transition-colors cursor-pointer',
            saved
              ? 'bg-red-500/20 border-red-400/55 text-red-300'
              : 'bg-[var(--av-bg-glass-strong)] border-[var(--av-border-default)] text-[var(--av-text-secondary)] hover:text-white'
          )}
        >
          <Heart className={cn('h-3.5 w-3.5', saved && 'fill-current')} aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
              {vehicle.manufacturer}
            </p>
            <Link to={detailRoute} className="block">
              <h4 className="mt-0.5 truncate font-display text-base sm:text-lg font-semibold text-[var(--av-text-primary)] hover:text-[var(--av-accent-ice)] transition-colors">
                {vehicle.name}
              </h4>
            </Link>
            {vehicle.variant && (
              <p className="mt-0.5 truncate text-xs text-[var(--av-text-muted)]">
                {vehicle.variant}
              </p>
            )}
          </div>

          <div className="text-right shrink-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
              Ex-Showroom
            </p>
            <p className="mt-0.5 font-mono text-sm font-semibold text-[var(--av-text-primary)]">
              {formatINR(vehicle.price)}
            </p>
          </div>
        </div>

        {/* Relevant available specifications */}
        <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[var(--av-border-subtle)] font-mono text-[11px] text-[var(--av-text-secondary)]">
          <div className="truncate">
            <span className="text-[var(--av-text-muted)]">Fuel: </span>
            {vehicle.fuelType}
          </div>
          <div className="truncate">
            <span className="text-[var(--av-text-muted)]">Trans: </span>
            {vehicle.transmission}
          </div>
          <div className="col-span-2 truncate">
            <span className="text-[var(--av-text-muted)]">Efficiency/Range: </span>
            {specs.mileageOrRange || 'Not specified in dataset'}
          </div>
        </div>

        <AdvisorMatchReason
          categoryLabel={categoryLabel}
          matchReason={matchReason}
          compatibilityEstimate={compatibilityEstimate}
        />

        {/* Actions */}
        <div className="mt-auto pt-3 border-t border-[var(--av-border-subtle)] flex flex-wrap items-center justify-between gap-2">
          <Link
            to={detailRoute}
            onClick={() => playSound('uiClick')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--av-text-primary)] hover:text-[var(--av-accent-ice)] transition-colors"
          >
            <span>View Details</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={() => {
              playSound('uiClick');
              toggleCompare(vehicle);
            }}
            aria-pressed={compared}
            className={cn(
              'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--av-radius-xs)] border font-mono text-[11px] transition-colors cursor-pointer',
              compared
                ? 'bg-[var(--av-accent-blue-soft)] border-[var(--av-border-accent)] text-[var(--av-accent-ice)]'
                : 'bg-[var(--av-bg-primary)] border-[var(--av-border-subtle)] text-[var(--av-text-secondary)] hover:border-[var(--av-border-default)] hover:text-white'
            )}
          >
            {compared ? (
              <Check className="h-3 w-3" aria-hidden="true" />
            ) : (
              <GitCompareArrows className="h-3 w-3" aria-hidden="true" />
            )}
            <span>{compared ? 'In Compare' : 'Add to Compare'}</span>
          </button>
        </div>
      </div>
    </m.article>
  );
}
