import { CheckCircle2, Disc3 } from 'lucide-react';

/**
 * Accessible track selector for Vehicle Sound Studio acoustic categories.
 */
export function SoundTrackSelector({
  tracks = [],
  selectedTrackId,
  availableAssetIds = [],
  playingTrackId = null,
  onSelectTrack,
}) {
  const availableSet = new Set(availableAssetIds);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="radiogroup" aria-label="Vehicle sound tracks">
      {tracks.map((track) => {
        const selected = selectedTrackId === track.id;
        const isPlaying = playingTrackId === track.id;
        const hasAsset =
          availableSet.has(track.id) ||
          (Array.isArray(track.sources) && track.sources.length > 0);

        return (
          <button
            key={track.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onSelectTrack?.(track.id)}
            className={`flex items-start justify-between gap-2 rounded-[var(--av-radius-sm)] border px-3 py-2.5 text-left cursor-pointer transition-colors ${
              selected
                ? 'border-red-500/55 bg-red-500/12 text-white'
                : 'border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] text-[var(--av-text-secondary)] hover:border-[var(--av-border-hover)] hover:text-white'
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Disc3
                  className={`h-3.5 w-3.5 shrink-0 ${
                    isPlaying ? 'animate-spin text-red-400' : selected ? 'text-red-400' : 'text-[var(--av-text-muted)]'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate text-xs font-medium">{track.label}</span>
              </div>
              <p className="mt-0.5 truncate text-[11px] text-[var(--av-text-muted)]">
                {track.description}
              </p>
            </div>

            {hasAsset ? (
              <CheckCircle2
                className="h-3.5 w-3.5 shrink-0 text-emerald-400 mt-0.5"
                aria-label="Verified recording available"
              />
            ) : (
              <span className="shrink-0 font-mono text-[9px] uppercase tracking-[0.08em] text-[var(--av-text-muted)] mt-0.5">
                Standby
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
