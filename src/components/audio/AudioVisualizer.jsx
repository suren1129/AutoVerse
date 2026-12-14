import { useReducedMotion } from '@/hooks/useReducedMotion';

const BAR_WEIGHTS = [0.35, 0.58, 0.85, 0.62, 0.94, 0.72, 0.5, 0.88, 0.65, 0.92, 0.54, 0.78, 0.44, 0.68, 0.82, 0.48];

/**
 * Lightweight showroom acoustic bar visualizer.
 * Uses pure GPU-friendly transform scaling and pauses motion when idle
 * or when `prefers-reduced-motion` is enabled.
 */
export function AudioVisualizer({
  playing = false,
  progress = 0,
  hasAsset = false,
}) {
  const prefersReducedMotion = useReducedMotion();
  const activeBarCount = Math.round(progress * BAR_WEIGHTS.length);

  return (
    <div
      className="flex h-12 items-end justify-between gap-1 rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] px-3 py-2"
      role="img"
      aria-label={
        playing
          ? 'Active vehicle sound waveform'
          : hasAsset
            ? 'Vehicle sound waveform ready'
            : 'Sound studio waveform standby'
      }
    >
      {BAR_WEIGHTS.map((weight, index) => {
        const isPastProgress = index <= activeBarCount && (playing || progress > 0);
        const barScale = playing && !prefersReducedMotion
          ? Math.max(0.28, Math.min(1, weight + ((index % 3) - 1) * 0.1))
          : Math.max(0.18, weight * 0.45);

        return (
          <span
            key={index}
            className={`w-full rounded-full transition-all duration-300 ${
              playing
                ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.45)]'
                : isPastProgress
                  ? 'bg-red-400/70'
                  : 'bg-white/15'
            }`}
            style={{
              height: `${Math.round(barScale * 100)}%`,
              transitionDelay: playing && !prefersReducedMotion ? `${(index % 4) * 45}ms` : '0ms',
            }}
          />
        );
      })}
    </div>
  );
}
