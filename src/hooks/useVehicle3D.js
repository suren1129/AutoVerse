import { useCallback, useEffect, useMemo, useState } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import {
  detectDeviceQualityTier,
  getVehicle3DAsset,
  supportsWebGL,
  THREE_CAMERA_PRESETS,
  THREE_QUALITY_PRESETS,
} from '@/lib/three/threeConfig';

/**
 * State & capability controller for the progressive-enhancement 3D showroom.
 * Keeps WebGL inactive until a verified 3D model is attached and active.
 */
export function useVehicle3D(vehicle, { containerRef = null, initialMode = 'gallery' } = {}) {
  const prefersReducedMotion = useReducedMotion();
  const asset = useMemo(() => getVehicle3DAsset(vehicle), [vehicle]);
  const has3DAsset = Boolean(asset);

  const [webglSupported] = useState(() => supportsWebGL());
  const [qualityTier] = useState(() =>
    detectDeviceQualityTier({ prefersReducedMotion })
  );

  const [mode, setMode] = useState(() =>
    initialMode === '3d' && has3DAsset && webglSupported ? '3d' : 'gallery'
  );
  const [cameraPreset, setCameraPreset] = useState('overview');
  const [selectedColorId, setSelectedColorId] = useState(
    () => asset?.supportedColors?.[0]?.id ?? null
  );
  const [zoomDistanceOffset, setZoomDistanceOffset] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const [isModelLoading, setIsModelLoading] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Sync defaults cleanly when navigating between vehicles
  useEffect(() => {
    setMode(initialMode === '3d' && has3DAsset && webglSupported ? '3d' : 'gallery');
    setCameraPreset('overview');
    setSelectedColorId(asset?.supportedColors?.[0]?.id ?? null);
    setZoomDistanceOffset(0);
    setModelReady(false);
    setIsModelLoading(false);
    setErrorMessage('');
  }, [asset, has3DAsset, initialMode, webglSupported]);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const handleFullscreenChange = () => {
      const currentTarget = containerRef?.current ?? null;
      setIsFullscreen(Boolean(document.fullscreenElement && document.fullscreenElement === currentTarget));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, [containerRef]);

  const qualityConfig = useMemo(
    () => THREE_QUALITY_PRESETS[qualityTier] ?? THREE_QUALITY_PRESETS.balanced,
    [qualityTier]
  );

  const activeColor = useMemo(() => {
    if (!asset?.supportedColors?.length) return null;
    return (
      asset.supportedColors.find((item) => item.id === selectedColorId) ??
      asset.supportedColors[0]
    );
  }, [asset, selectedColorId]);

  const activate3D = useCallback(() => {
    if (!has3DAsset || !webglSupported) return false;
    setErrorMessage('');
    setIsModelLoading(true);
    setMode('3d');
    return true;
  }, [has3DAsset, webglSupported]);

  const showGallery = useCallback(() => {
    setMode('gallery');
  }, []);

  const selectPreset = useCallback((presetId) => {
    if (!THREE_CAMERA_PRESETS[presetId]) return;
    setCameraPreset(presetId);
    setZoomDistanceOffset(0);
    setResetSignal((n) => n + 1);
  }, []);

  const resetCamera = useCallback(() => {
    setCameraPreset('overview');
    setZoomDistanceOffset(0);
    setResetSignal((n) => n + 1);
  }, []);

  const zoomIn = useCallback(() => {
    setZoomDistanceOffset((prev) => Math.max(-1.6, Number((prev - 0.55).toFixed(2))));
    setResetSignal((n) => n + 1);
  }, []);

  const zoomOut = useCallback(() => {
    setZoomDistanceOffset((prev) => Math.min(2.2, Number((prev + 0.55).toFixed(2))));
    setResetSignal((n) => n + 1);
  }, []);

  const handleModelLoaded = useCallback(() => {
    setIsModelLoading(false);
    setModelReady(true);
    setErrorMessage('');
  }, []);

  const handleModelError = useCallback((err) => {
    setIsModelLoading(false);
    setModelReady(false);
    setErrorMessage(
      err?.message || 'Unable to load the interactive 3D vehicle asset.'
    );
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef?.current;
    if (!el || typeof document === 'undefined') return;
    try {
      if (document.fullscreenElement === el) {
        await document.exitFullscreen?.();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      }
    } catch {
      // Fullscreen may be blocked in restricted contexts
    }
  }, [containerRef]);

  return {
    asset,
    has3DAsset,
    webglSupported,
    prefersReducedMotion,
    qualityTier,
    qualityConfig,
    mode,
    setMode,
    activate3D,
    showGallery,
    cameraPreset,
    selectPreset,
    resetCamera,
    zoomIn,
    zoomOut,
    zoomDistanceOffset,
    resetSignal,
    supportedColors: asset?.supportedColors ?? [],
    activeColor,
    setSelectedColorId,
    isModelLoading,
    modelReady,
    errorMessage,
    handleModelLoaded,
    handleModelError,
    isFullscreen,
    toggleFullscreen,
  };
}
