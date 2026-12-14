import { Link } from 'react-router-dom';
import { m } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  RefreshCw,
  X,
} from 'lucide-react';
import { ImageReveal } from '@/components/common/ImageReveal';
import { Badge } from '@/components/ui/Badge';
import { useAudio } from '@/hooks/useAudio';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { AV_EASING } from '@/lib/motion/transitions';
import { formatINR } from '@/utils/formatters';
import { ROUTES } from '@/constants/navigation';

export function CompareVehicleCard({
  vehicle,
  index,
  totalCount,
  onRemove,
  onReplace,
  onMoveLeft,
  onMoveRight,
}) {
  const { playSound } = useAudio();
  const prefersReducedMotion = useReducedMotion();

  const detailPath =
    vehicle.vehicleType === 'bike'
      ? `${ROUTES.BIKES}/${vehicle.slug}`
      : `${ROUTES.CARS}/${vehicle.slug}`;

  return (
    <m.article
      layout={!prefersReducedMotion}
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
      transition={{
        duration: prefersReducedMotion ? 0.01 : 0.28,
        delay: prefersReducedMotion ? 0 : index * 0.04,
        ease: AV_EASING,
      }}
      className="group relative flex h-full flex-col rounded-[var(--av-radius-md)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-charcoal)] hover:border-red-500/40 transition-colors overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px] scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left bg-gradient-to-r from-red-500 via-[var(--av-accent-blue-bright)] to-transparent"
      />

      <div className="relative">
        <Link
          to={detailPath}
          onClick={() => playSound('uiClick')}
          className="block focus-visible:outline-none"
        >
          <ImageReveal
            src={vehicle.image}
            alt={vehicle.imageAlt}
            aspectClass="aspect-[16/10]"
            hoverZoom
            className="border-b border-[var(--av-border-subtle)]"
          >
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--av-bg-charcoal)]/80 via-transparent to-transparent" />
            <div className="absolute top-3 left-3">
              <Badge tone={vehicle.vehicleType === 'bike' ? 'violet' : 'electric'}>
                {vehicle.category}
              </Badge>
            </div>
          </ImageReveal>
        </Link>

        <button
          type="button"
          onClick={() => {
            playSound('uiClick');
            onRemove(vehicle.vehicleType, vehicle.slug);
          }}
          aria-label={`Remove ${vehicle.name} from comparison`}
          className="absolute top-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-[var(--av-radius-sm)] bg-[var(--av-bg-glass-strong)] border border-[var(--av-border-default)] text-[var(--av-text-secondary)] hover:text-white hover:border-red-400/50 transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
            {vehicle.manufacturer}
          </p>

          <Link
            to={detailPath}
            onClick={() => playSound('uiClick')}
            className="group/link inline-flex items-center gap-1 mt-1"
          >
            <h2 className="font-display text-lg font-semibold tracking-[-0.02em] text-[var(--av-text-primary)] group-hover/link:text-[var(--av-accent-ice)] transition-colors">
              {vehicle.name}
            </h2>
            <ArrowUpRight
              className="h-3.5 w-3.5 shrink-0 text-[var(--av-text-muted)] group-hover/link:text-[var(--av-accent-ice)] transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>

          {vehicle.variant && (
            <p className="mt-0.5 text-xs text-[var(--av-text-muted)] truncate">
              {vehicle.variant}
            </p>
          )}

          <div className="mt-3 pt-3 border-t border-[var(--av-border-subtle)] flex items-baseline justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
              Ex-Showroom
            </span>
            <span className="font-mono text-sm font-semibold text-[var(--av-text-primary)]">
              {formatINR(vehicle.price)}
            </span>
          </div>
        </div>

        {/* Column controls: Replace + Reorder */}
        <div className="mt-4 pt-3.5 border-t border-[var(--av-border-subtle)] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              playSound('uiClick');
              onReplace(vehicle);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--av-radius-xs)] border border-[var(--av-border-default)] bg-[var(--av-bg-primary)] text-xs font-medium text-[var(--av-text-secondary)] hover:text-white hover:border-[var(--av-border-accent)] transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            <span>Replace</span>
          </button>

          {totalCount > 1 && (
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  playSound('uiClick');
                  onMoveLeft(index);
                }}
                disabled={index === 0}
                aria-label={`Move ${vehicle.name} left`}
                className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--av-radius-xs)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] text-[var(--av-text-secondary)] hover:text-white disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  playSound('uiClick');
                  onMoveRight(index);
                }}
                disabled={index === totalCount - 1}
                aria-label={`Move ${vehicle.name} right`}
                className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--av-radius-xs)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] text-[var(--av-text-secondary)] hover:text-white disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
              >
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </m.article>
  );
}
