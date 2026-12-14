import { Component, lazy, Suspense, useRef } from 'react';
import {
  Box,
  Camera,
  Maximize2,
  Minimize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { VehicleGallery } from '@/components/vehicles/VehicleGallery';
import { useVehicle3D } from '@/hooks/useVehicle3D';
import { useAudio } from '@/hooks/useAudio';
import {
  THREE_CAMERA_PRESETS,
  THREE_CAMERA_PRESET_IDS,
} from '@/lib/three/threeConfig';

const LazyVehicleScene = lazy(() => import('@/components/three/VehicleScene'));

class ThreeSceneErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Unable to render interactive 3D view.',
    };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback?.(this.state.message) ?? null;
    }
    return this.props.children;
  }
}

/**
 * Progressive-enhancement Vehicle Showcase combining existing multi-angle
 * verified photography (`VehicleGallery`) with optional lazy-loaded Three.js
 * 3D inspection whenever a verified GLB/GLTF asset exists for the vehicle.
 */
export function Vehicle3DViewer({ vehicle }) {
  const viewerRef = useRef(null);
  const { playSound } = useAudio();
  const {
    asset,
    has3DAsset,
    webglSupported,
    prefersReducedMotion,
    qualityConfig,
    mode,
    activate3D,
    showGallery,
    cameraPreset,
    selectPreset,
    resetCamera,
    zoomIn,
    zoomOut,
    zoomDistanceOffset,
    resetSignal,
    supportedColors,
    activeColor,
    setSelectedColorId,
    isModelLoading,
    errorMessage,
    handleModelLoaded,
    handleModelError,
    isFullscreen,
    toggleFullscreen,
  } = useVehicle3D(vehicle, { containerRef: viewerRef });

  const renderFallbackGallery = (statusNote = '') => (
    <div className="space-y-3">
      <VehicleGallery
        images={vehicle?.gallery}
        primaryImage={vehicle?.image}
        alt={vehicle?.imageAlt || vehicle?.name}
      />
      {statusNote && (
        <p className="text-xs text-[var(--av-text-muted)] px-1">{statusNote}</p>
      )}
    </div>
  );

  // If no verified 3D model is supplied or WebGL isn't available, preserve clean photography showcase
  if (!has3DAsset || !webglSupported) {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-elevated)]/70 px-3.5 py-2">
          <div className="flex items-center gap-2 text-xs text-[var(--av-text-secondary)]">
            <Camera className="h-3.5 w-3.5 text-red-400" aria-hidden="true" />
            <span>Studio Photography Mode</span>
          </div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
            <Box className="h-3 w-3" aria-hidden="true" />
            {!webglSupported
              ? '3D unavailable on this browser'
              : '3D model pending studio GLB asset'}
          </span>
        </div>
        {renderFallbackGallery()}
      </div>
    );
  }

  return (
    <div ref={viewerRef} className="space-y-3">
      {/* Mode Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-elevated)]/80 px-3 py-2">
        <div className="inline-flex items-center gap-1 rounded-[var(--av-radius-xs)] bg-[var(--av-bg-primary)] p-0.5 border border-[var(--av-border-subtle)]">
          <button
            type="button"
            onClick={() => {
              playSound('uiClick');
              showGallery();
            }}
            aria-pressed={mode === 'gallery'}
            className={`inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
              mode === 'gallery'
                ? 'bg-red-500/20 text-white border border-red-500/40'
                : 'text-[var(--av-text-muted)] hover:text-white'
            }`}
          >
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Photos</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('vehicleReveal');
              activate3D();
            }}
            aria-pressed={mode === '3d'}
            className={`inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
              mode === '3d'
                ? 'bg-red-500/20 text-white border border-red-500/40'
                : 'text-[var(--av-text-muted)] hover:text-white'
            }`}
          >
            <Box className="h-3.5 w-3.5" aria-hidden="true" />
            <span>3D View</span>
          </button>
        </div>

        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--av-text-muted)]">
          {mode === '3d'
            ? `${qualityConfig.label} · Drag to Orbit`
            : asset.attribution}
        </span>
      </div>

      {mode === 'gallery' || errorMessage ? (
        renderFallbackGallery(errorMessage)
      ) : (
        <div className="space-y-3">
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[var(--av-radius-md)] border border-[var(--av-border-subtle)] bg-[#090b10]">
            <ThreeSceneErrorBoundary
              fallback={(msg) =>
                renderFallbackGallery(msg)
              }
            >
              <Suspense
                fallback={
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#090b10] text-center p-6">
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-red-500 border-t-transparent" />
                    <p className="font-mono text-xs uppercase tracking-[0.14em] text-[var(--av-text-muted)]">
                      Initializing 3D Showroom…
                    </p>
                  </div>
                }
              >
                <LazyVehicleScene
                  asset={asset}
                  qualityConfig={qualityConfig}
                  cameraPreset={cameraPreset}
                  zoomDistanceOffset={zoomDistanceOffset}
                  resetSignal={resetSignal}
                  activeColor={activeColor}
                  prefersReducedMotion={prefersReducedMotion}
                  onModelLoaded={handleModelLoaded}
                  onWebGLContextError={handleModelError}
                />
              </Suspense>
            </ThreeSceneErrorBoundary>

            {isModelLoading && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#090b10]/70 backdrop-blur-xs">
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-white">
                  Loading 3D Vehicle…
                </p>
              </div>
            )}

            {/* Top-Right Fullscreen & Reset Overlay */}
            <div className="absolute top-3 right-3 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  playSound('uiClick');
                  zoomIn();
                }}
                aria-label="Zoom in 3D view"
                className="flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-black/65 text-white hover:border-red-500/50 cursor-pointer"
              >
                <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  playSound('uiClick');
                  zoomOut();
                }}
                aria-label="Zoom out 3D view"
                className="flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-black/65 text-white hover:border-red-500/50 cursor-pointer"
              >
                <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  playSound('uiClick');
                  resetCamera();
                }}
                aria-label="Reset 3D camera"
                className="flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-black/65 text-white hover:border-red-500/50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  playSound('uiClick');
                  toggleFullscreen();
                }}
                aria-label={isFullscreen ? 'Exit 3D fullscreen' : 'Enter 3D fullscreen'}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-black/65 text-white hover:border-red-500/50 cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Camera Presets & Supported Color Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--av-radius-sm)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-elevated)] px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="3D Camera Angles">
              {THREE_CAMERA_PRESET_IDS.map((presetId) => {
                const preset = THREE_CAMERA_PRESETS[presetId];
                const active = cameraPreset === presetId;
                return (
                  <button
                    key={presetId}
                    type="button"
                    onClick={() => {
                      playSound('uiClick');
                      selectPreset(presetId);
                    }}
                    aria-pressed={active}
                    className={`rounded-[var(--av-radius-xs)] border px-2.5 py-1 font-mono text-[11px] cursor-pointer transition-colors ${
                      active
                        ? 'border-red-500/55 bg-red-500/15 text-white'
                        : 'border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] text-[var(--av-text-muted)] hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {supportedColors.length > 0 && (
              <div className="flex items-center gap-2" role="group" aria-label="Paint Finish">
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--av-text-muted)]">
                  Finish
                </span>
                {supportedColors.map((swatch) => {
                  const selected = activeColor?.id === swatch.id;
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      onClick={() => {
                        playSound('uiClick');
                        setSelectedColorId(swatch.id);
                      }}
                      title={swatch.label}
                      aria-label={`Select paint finish ${swatch.label}`}
                      aria-pressed={selected}
                      className={`h-5 w-5 rounded-full border cursor-pointer transition-transform ${
                        selected
                          ? 'scale-110 border-white ring-2 ring-red-500/70'
                          : 'border-white/25 hover:scale-105'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
