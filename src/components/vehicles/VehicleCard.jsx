import { Link } from 'react-router-dom';
import { m } from 'motion/react';
import {
  ArrowUpRight,
  Check,
  Fuel,
  Gauge,
  GitCompareArrows,
  Heart,
} from 'lucide-react';
import { ImageReveal } from '@/components/common/ImageReveal';
import { Badge } from '@/components/ui/Badge';
import { useAudio } from '@/hooks/useAudio';
import { useCompare } from '@/hooks/useCompare';
import { usePointerTilt } from '@/hooks/usePointerTilt';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useWishlist } from '@/hooks/useWishlist';
import { AV_EASING } from '@/lib/motion/transitions';
import { formatINR } from '@/utils/formatters';
import { ROUTES } from '@/constants/navigation';
import { cn } from '@/utils/cn';

/**
 * Unified interactive vehicle card for Home featured showcase, Cars discovery,
 * Motorcycles discovery, and Wishlist. Supports GPU 3D tilt & spotlight on
 * fine pointers while preserving touch & reduced-motion ergonomics.
 */
export function VehicleCard({ vehicle, index = 0, className }) {
  const vehicleType = vehicle.vehicleType || vehicle.type || 'car';
  const slug = vehicle.slug || vehicle.id;
  const price = vehicle.price ?? vehicle.startingPriceInr;

  const detailRoute =
    vehicleType === 'bike'
      ? `${ROUTES.BIKES}/${slug}`
      : `${ROUTES.CARS}/${slug}`;

  const { isWishlisted, toggleWishlist } = useWishlist();
  const { isInCompare, toggleCompare } = useCompare();
  const { playSound } = useAudio();
  const prefersReducedMotion = useReducedMotion();
  const { enabled: tiltEnabled, tiltStyle, handlers } = usePointerTilt({
    maxTilt: 4.5,
  });

  const saved = isWishlisted(vehicleType, slug);
  const compared = isInCompare(vehicleType, slug);

  const normalizedVehicle = {
    id: vehicle.id,
    slug,
    vehicleType,
    manufacturer: vehicle.manufacturer,
    name: vehicle.name,
    variant: vehicle.variant ?? null,
    category: vehicle.category,
    price,
    fuelType: vehicle.fuelType,
    transmission: vehicle.transmission ?? vehicle.segmentCode ?? 'Standard',
    image: vehicle.image,
    imageAlt: vehicle.imageAlt,
  };

  const secondaryMetric =
    vehicleType === 'bike'
      ? vehicle.specifications?.displacement ||
        vehicle.powertrainSpec ||
        vehicle.transmission
      : vehicle.transmission || vehicle.powertrainSpec || 'Automatic';

  const tertiaryMetric =
    vehicleType === 'bike'
      ? vehicle.specifications?.mileageOrRange || vehicle.fuelType
      : vehicle.fuelType;

  const handleToggleWishlist = () => {
    playSound(saved ? 'uiClick' : 'wishlistSuccess');
    toggleWishlist(normalizedVehicle);
  };

  const handleToggleCompare = () => {
    playSound('uiClick');
    toggleCompare(normalizedVehicle);
  };

  return (
    <m.article
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{
        duration: prefersReducedMotion ? 0.01 : 0.34,
        delay: prefersReducedMotion ? 0 : Math.min(index * 0.04, 0.2),
        ease: AV_EASING,
      }}
      style={tiltStyle}
      {...handlers}
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-[var(--av-radius-md)]',
        'bg-[var(--av-bg-charcoal)] border border-[var(--av-border-subtle)]',
        'hover:border-red-500/45 focus-within:border-[var(--av-border-accent)] transition-colors duration-300',
        tiltEnabled && 'will-change-transform',
        className
      )}
    >
      {/* Subtle pointer-tracking spotlight bloom on desktop hover */}
      {tiltEnabled && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{
            background:
              'radial-gradient(240px circle at var(--av-spot-x, 50%) var(--av-spot-y, 50%), rgba(220, 38, 38, 0.12), rgba(59, 130, 246, 0.05) 45%, transparent 72%)',
          }}
        />
      )}

      {/* Subtle top hairline accent on hover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[2px] scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left bg-gradient-to-r from-red-500 via-[var(--av-accent-blue-bright)] to-transparent"
      />

      <div className="relative">
        <Link
          to={detailRoute}
          onClick={() => playSound('uiClick')}
          className="block focus-visible:outline-none"
        >
          <ImageReveal
            src={vehicle.image}
            alt={vehicle.imageAlt}
            aspectClass="aspect-[16/10]"
            className="border-b border-[var(--av-border-subtle)]"
          >
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--av-bg-charcoal)]/85 via-transparent to-transparent" />
            <div className="absolute top-3 left-3 flex items-center gap-2">
              <Badge tone={vehicleType === 'bike' ? 'violet' : 'electric'}>
                {vehicle.category}
              </Badge>
            </div>
            {(vehicle.isDemoData || vehicle.dataMeta?.isDemo) && (
              <span className="absolute bottom-2.5 right-3 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
                Sample Spec
              </span>
            )}
          </ImageReveal>
        </Link>

        {/* Animated Wishlist Heart */}
        <m.button
          type="button"
          onClick={handleToggleWishlist}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.9 }}
          aria-label={
            saved
              ? `Remove ${vehicle.name} from wishlist`
              : `Save ${vehicle.name} to wishlist`
          }
          aria-pressed={saved}
          className={cn(
            'absolute top-3 right-3 z-20 inline-flex h-8 w-8 items-center justify-center rounded-[var(--av-radius-sm)] border backdrop-blur-md transition-colors cursor-pointer',
            saved
              ? 'bg-red-500/20 border-red-400/55 text-red-300'
              : 'bg-[var(--av-bg-glass-strong)] border-[var(--av-border-default)] text-[var(--av-text-secondary)] hover:text-white hover:border-[var(--av-border-strong)]'
          )}
        >
          <m.span
            key={saved ? 'saved' : 'unsaved'}
            initial={prefersReducedMotion ? false : { scale: saved ? 0.75 : 1 }}
            animate={prefersReducedMotion ? undefined : { scale: saved ? [0.8, 1.28, 1] : 1 }}
            transition={{ duration: 0.28, ease: AV_EASING }}
            className="inline-flex"
          >
            <Heart
              className={cn('h-3.5 w-3.5', saved && 'fill-current')}
              aria-hidden="true"
            />
          </m.span>
        </m.button>
      </div>

      <div className="relative z-10 flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
              {vehicle.manufacturer}
            </p>
            <Link
              to={detailRoute}
              onClick={() => playSound('uiClick')}
              className="block"
            >
              <h3 className="mt-1 truncate font-display text-lg font-semibold tracking-[-0.02em] text-[var(--av-text-primary)] group-hover:text-[var(--av-accent-ice)] transition-colors">
                {vehicle.name}
              </h3>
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
            <p className="mt-0.5 font-mono text-sm font-medium text-[var(--av-text-primary)]">
              {formatINR(price)}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 pt-4 border-t border-[var(--av-border-subtle)] transition-colors group-hover:border-white/10">
          <div className="flex items-center gap-2 text-xs text-[var(--av-text-secondary)]">
            <Gauge
              className="h-3.5 w-3.5 shrink-0 text-[var(--av-accent-blue-bright)]"
              aria-hidden="true"
            />
            <span className="truncate font-mono text-[11px]">
              {secondaryMetric}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-[var(--av-text-secondary)]">
            <Fuel
              className="h-3.5 w-3.5 shrink-0 text-[var(--av-accent-violet-bright)]"
              aria-hidden="true"
            />
            <span className="truncate font-mono text-[11px]">
              {tertiaryMetric}
            </span>
          </div>
        </div>

        <div className="mt-5 pt-3.5 border-t border-[var(--av-border-subtle)] flex items-center justify-between gap-2">
          <Link
            to={detailRoute}
            onClick={() => playSound('uiClick')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--av-text-primary)] hover:text-[var(--av-accent-ice)] transition-colors"
          >
            <span>View Details</span>
            <ArrowUpRight
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>

          <m.button
            type="button"
            onClick={handleToggleCompare}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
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
            <span>{compared ? 'Added' : 'Compare'}</span>
          </m.button>
        </div>
      </div>
    </m.article>
  );
}
