import { Suspense, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { ModelLoader } from '@/components/three/ModelLoader';
import { VehicleControls } from '@/components/three/VehicleControls';
import { VehicleLighting } from '@/components/three/VehicleLighting';

/**
 * Lazy-loaded React Three Fiber Canvas.
 * Uses demand-driven rendering (`frameloop="demand"`) so idle scenes consume
 * zero steady-state animation frames.
 */
export function VehicleScene({
  asset,
  qualityConfig,
  cameraPreset,
  zoomDistanceOffset,
  resetSignal,
  activeColor,
  prefersReducedMotion,
  onModelLoaded,
  onWebGLContextError,
}) {
  const handleCreated = useCallback(
    ({ gl }) => {
      const domElement = gl?.domElement;
      if (!domElement) return;
      const onLost = (event) => {
        event.preventDefault?.();
        onWebGLContextError?.(
          new Error('WebGL context lost on this device. Falling back to gallery view.')
        );
      };
      domElement.addEventListener('webglcontextlost', onLost, { once: true });
    },
    [onWebGLContextError]
  );

  return (
    <Canvas
      frameloop="demand"
      dpr={qualityConfig?.dpr ?? [1, 1.5]}
      shadows={Boolean(qualityConfig?.shadows)}
      camera={{ position: [4.2, 1.75, 4.4], fov: 40, near: 0.1, far: 50 }}
      gl={{
        antialias: Boolean(qualityConfig?.antialias),
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      }}
      onCreated={handleCreated}
      className="h-full w-full touch-none"
    >
      <VehicleLighting qualityConfig={qualityConfig} />

      <Suspense fallback={null}>
        <ModelLoader
          modelUrl={asset.modelUrl}
          targetScale={asset.targetScale}
          activeColor={activeColor}
          castShadows={Boolean(qualityConfig?.shadows)}
          onLoaded={onModelLoaded}
        />
      </Suspense>

      <VehicleControls
        cameraPreset={cameraPreset}
        zoomDistanceOffset={zoomDistanceOffset}
        resetSignal={resetSignal}
        prefersReducedMotion={prefersReducedMotion}
      />
    </Canvas>
  );
}

export default VehicleScene;
