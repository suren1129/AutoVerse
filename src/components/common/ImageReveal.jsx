import { useState } from 'react';
import { CarFront } from 'lucide-react';
import { cn } from '@/utils/cn';

/**
 * Responsive automotive media container with aspect ratio enforcement,
 * smooth scale transition on group hover, loading shimmer, and clean fallback UI.
 */
export function ImageReveal({
  src,
  alt,
  aspectClass = 'aspect-[16/10]',
  className,
  imgClassName,
  priority = false,
  hoverZoom = true,
  children,
}) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  return (
    <div
      className={cn(
        'relative overflow-hidden bg-[var(--av-bg-primary)]',
        aspectClass,
        className
      )}
    >
      {!hasError && src ? (
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          onLoad={() => setIsLoaded(true)}
          onError={() => setHasError(true)}
          className={cn(
            'h-full w-full object-cover object-center transition-all duration-500 ease-out',
            isLoaded ? 'opacity-100' : 'opacity-0',
            hoverZoom && 'group-hover:scale-[1.04]',
            imgClassName
          )}
        />
      ) : (
        <div
          className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[var(--av-bg-elevated)] text-[var(--av-text-muted)]"
          role="img"
          aria-label={alt}
        >
          <CarFront className="h-7 w-7 opacity-60" aria-hidden="true" />
          <span className="font-mono text-[10px] uppercase tracking-[0.12em]">
            Visual Unavailable
          </span>
        </div>
      )}

      {!isLoaded && !hasError && (
        <div
          className="absolute inset-0 bg-[var(--av-bg-elevated)] animate-pulse"
          aria-hidden="true"
        />
      )}

      {children}
    </div>
  );
}
