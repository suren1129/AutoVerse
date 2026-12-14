import { useEffect, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ImageReveal } from '@/components/common/ImageReveal';
import { useAudio } from '@/hooks/useAudio';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { AV_EASING } from '@/lib/motion/transitions';
import { cn } from '@/utils/cn';

/**
 * Vehicle detail page photo gallery with smooth AnimatePresence transitions,
 * prev/next controls, responsive thumbnail strip, and loading placeholder.
 */
export function VehicleGallery({ images = [], alt, primaryImage }) {
  const validImages = images.length > 0 ? images : [primaryImage].filter(Boolean);
  const [activeIndex, setActiveIndex] = useState(0);
  const { playSound } = useAudio();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    setActiveIndex(0);
  }, [primaryImage]);

  const safeIndex = Math.min(activeIndex, Math.max(0, validImages.length - 1));
  const currentImage = validImages[safeIndex] ?? primaryImage;

  const selectIndex = (nextIdx) => {
    if (nextIdx === safeIndex || validImages.length <= 1) return;
    playSound('cinematicWhoosh');
    setActiveIndex(nextIdx);
  };

  const stepImage = (delta) => {
    if (validImages.length <= 1) return;
    const nextIdx = (safeIndex + delta + validImages.length) % validImages.length;
    selectIndex(nextIdx);
  };

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-[var(--av-radius-md)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-charcoal)]">
        <AnimatePresence mode="wait">
          <m.div
            key={currentImage || 'placeholder'}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 1.015 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.99 }}
            transition={{
              duration: prefersReducedMotion ? 0.01 : 0.28,
              ease: AV_EASING,
            }}
          >
            <ImageReveal
              src={currentImage}
              alt={alt}
              aspectClass="aspect-[16/9]"
              priority
              hoverZoom={false}
            />
          </m.div>
        </AnimatePresence>

        {validImages.length > 1 && (
          <>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/60 to-transparent" />
            <span className="absolute bottom-3 left-3 rounded-full border border-white/15 bg-black/60 px-2.5 py-0.5 font-mono text-[10px] text-white/90 backdrop-blur-md">
              {safeIndex + 1} / {validImages.length}
            </span>

            <div className="absolute bottom-2.5 right-3 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => stepImage(-1)}
                aria-label="Previous vehicle image"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/65 text-white hover:border-red-400/60 hover:bg-black/85 backdrop-blur-md cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => stepImage(1)}
                aria-label="Next vehicle image"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/65 text-white hover:border-red-400/60 hover:bg-black/85 backdrop-blur-md cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </>
        )}
      </div>

      {validImages.length > 1 && (
        <div className="av-no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
          {validImages.map((imgSrc, idx) => {
            const active = idx === safeIndex;
            return (
              <button
                key={`${imgSrc}-${idx}`}
                type="button"
                onClick={() => selectIndex(idx)}
                aria-label={`View image ${idx + 1}`}
                aria-pressed={active}
                className={cn(
                  'relative h-16 w-28 shrink-0 overflow-hidden rounded-[var(--av-radius-sm)] border transition-all cursor-pointer',
                  active
                    ? 'border-red-500 ring-1 ring-red-500/45'
                    : 'border-[var(--av-border-subtle)] opacity-70 hover:opacity-100'
                )}
              >
                <img
                  src={imgSrc}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
