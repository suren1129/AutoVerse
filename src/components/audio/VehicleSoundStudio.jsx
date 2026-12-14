import { useEffect, useMemo, useState } from 'react';
import { AudioWaveform, Info, Pause, Play, Square, Volume2 } from 'lucide-react';
import { AudioVisualizer } from '@/components/audio/AudioVisualizer';
import { SoundTrackSelector } from '@/components/audio/SoundTrackSelector';
import { useAudio } from '@/hooks/useAudio';
import { getVehiclePreviewTracks } from '@/lib/audio/audioConfig';

function formatClock(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

/**
 * Interactive Vehicle Sound Preview Studio built atop the single Phase 1
 * Howler audio engine (`AudioContext`). Playback is strictly user-initiated,
 * stops previous tracks automatically, and enters an honest standby state when
 * no licensed recording is yet registered for a track.
 */
export function VehicleSoundStudio({ vehicle }) {
  const {
    activePreviewId,
    previewPlaying,
    previewProgress,
    previewDuration,
    availablePreviewAssets,
    masterVolume,
    setMasterVolume,
    playPreview,
    pausePreview,
    stopPreview,
    seekPreview,
    playSound,
  } = useAudio();

  const tracks = useMemo(() => getVehiclePreviewTracks(vehicle), [vehicle]);
  const [selectedTrackId, setSelectedTrackId] = useState(
    () => tracks[0]?.id ?? 'engineIgnition'
  );
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    setSelectedTrackId(tracks[0]?.id ?? 'engineIgnition');
    setStatusMessage('');
    return () => {
      stopPreview();
    };
  }, [vehicle?.slug, tracks, stopPreview]);

  useEffect(() => {
    if (previewPlaying && activePreviewId && tracks.some((t) => t.id === activePreviewId)) {
      setSelectedTrackId(activePreviewId);
    }
  }, [previewPlaying, activePreviewId, tracks]);

  const activeTrack =
    tracks.find((item) => item.id === selectedTrackId) ?? tracks[0] ?? null;

  const isSelectedTrackActive =
    activeTrack && activePreviewId === activeTrack.id && previewPlaying;

  const availableSet = new Set(availablePreviewAssets || []);
  const selectedTrackHasAsset = Boolean(
    activeTrack &&
      (availableSet.has(activeTrack.id) ||
        (Array.isArray(activeTrack.sources) && activeTrack.sources.length > 0))
  );

  const handleTogglePlayback = () => {
    if (!activeTrack) return;
    if (isSelectedTrackActive) {
      pausePreview();
      return;
    }

    const result = playPreview(activeTrack.id, { sources: activeTrack.sources });
    if (!result?.started) {
      setStatusMessage(
        `No verified ${activeTrack.label.toLowerCase()} recording is assigned to ${vehicle?.name || 'this vehicle'} yet. Add or upload an audio file in Admin to play it here.`
      );
    } else {
      setStatusMessage('');
    }
  };

  const handleSelectTrack = (trackId) => {
    playSound('uiClick');
    setSelectedTrackId(trackId);
    setStatusMessage('');
    const nextTrack = tracks.find((t) => t.id === trackId);
    if (previewPlaying && activePreviewId !== trackId) {
      const result = playPreview(trackId, { sources: nextTrack?.sources });
      if (!result?.started) {
        stopPreview();
      }
    }
  };

  return (
    <section
      aria-labelledby="sound-studio-heading"
      className="av-surface-panel p-6 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-red-400 flex items-center gap-1.5">
            <AudioWaveform className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Acoustic Showroom</span>
          </p>
          <h2
            id="sound-studio-heading"
            className="mt-1 font-display text-lg font-semibold tracking-[-0.02em] text-[var(--av-text-primary)]"
          >
            Vehicle Sound Studio
          </h2>
        </div>

        <span className="rounded-full border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
          {activeTrack?.isCustomVehicleAudio
            ? 'Custom Vehicle Audio'
            : selectedTrackHasAsset
              ? 'Studio Cue Ready'
              : 'Standby Mode'}
        </span>
      </div>

      <SoundTrackSelector
        tracks={tracks}
        selectedTrackId={activeTrack?.id}
        availableAssetIds={availablePreviewAssets}
        playingTrackId={previewPlaying ? activePreviewId : null}
        onSelectTrack={handleSelectTrack}
      />

      <AudioVisualizer
        playing={Boolean(isSelectedTrackActive)}
        progress={activePreviewId === activeTrack?.id ? previewProgress : 0}
        hasAsset={selectedTrackHasAsset}
      />

      {/* Playback Controls & Progress */}
      <div className="space-y-3 rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlayback}
              className="inline-flex h-9 items-center gap-1.5 rounded-[var(--av-radius-xs)] border border-red-500/45 bg-red-600/90 px-3.5 text-xs font-medium text-white hover:bg-red-500 cursor-pointer transition-colors"
            >
              {isSelectedTrackActive ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Preview {activeTrack?.label}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                playSound('uiClick');
                stopPreview();
              }}
              aria-label="Stop sound preview"
              disabled={!previewPlaying && previewProgress === 0}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--av-radius-xs)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-elevated)] text-[var(--av-text-secondary)] hover:text-white disabled:opacity-40 cursor-pointer transition-colors"
            >
              <Square className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Volume2 className="h-3.5 w-3.5 text-[var(--av-text-muted)]" aria-hidden="true" />
            <input
              type="range"
              min={0}
              max={100}
              value={masterVolume}
              onChange={(e) => setMasterVolume(Number(e.target.value))}
              aria-label="Master sound studio volume"
              className="h-1.5 w-24 accent-red-500 cursor-pointer"
            />
            <span className="font-mono text-[11px] tabular-nums text-[var(--av-text-secondary)] w-8 text-right">
              {masterVolume}%
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round((activePreviewId === activeTrack?.id ? previewProgress : 0) * 100)}
            onChange={(e) => seekPreview(Number(e.target.value) / 100)}
            disabled={!selectedTrackHasAsset}
            aria-label="Audio preview playback progress"
            className="h-1.5 flex-1 accent-red-500 cursor-pointer disabled:opacity-40"
          />
          <span className="font-mono text-[10px] tabular-nums text-[var(--av-text-muted)]">
            {formatClock(previewDuration * previewProgress)} / {formatClock(previewDuration)}
          </span>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)]/70 px-3.5 py-2.5 text-xs text-[var(--av-text-muted)] leading-relaxed">
        <Info className="h-4 w-4 shrink-0 text-[var(--av-accent-ice)] mt-0.5" aria-hidden="true" />
        <p>
          {statusMessage ||
            (activeTrack?.isCustomVehicleAudio
              ? `Playing custom audio configured for ${vehicle?.name || 'this vehicle'} via Admin CMS.`
              : selectedTrackHasAsset
                ? `Playing synthesized studio acoustic cue (${activeTrack?.expectedPath}). Upload per-vehicle audio from the Admin Vehicles editor to customize this sound.`
                : `Acoustic studio controls are ready. Place licensed audio in ${activeTrack?.expectedPath || '/audio/previews/'} or upload via Admin to enable playback.`)}
        </p>
      </div>
    </section>
  );
}
