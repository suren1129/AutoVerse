import { useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { THREE_CAMERA_PRESETS } from '@/lib/three/threeConfig';

/**
 * 360-degree touch & mouse OrbitControls with smooth demand-rendered
 * camera transitions between front, side, rear, overview, and zoom states.
 */
export function VehicleControls({
  cameraPreset = 'overview',
  zoomDistanceOffset = 0,
  resetSignal = 0,
  prefersReducedMotion = false,
}) {
  const controlsRef = useRef(null);
  const { camera, invalidate } = useThree();
  const desiredPosRef = useRef(new THREE.Vector3(4.2, 1.75, 4.4));
  const desiredTargetRef = useRef(new THREE.Vector3(0, 0.45, 0));
  const transitioningRef = useRef(false);

  useEffect(() => {
    const preset =
      THREE_CAMERA_PRESETS[cameraPreset] ?? THREE_CAMERA_PRESETS.overview;
    const basePos = new THREE.Vector3(...preset.position);
    const target = new THREE.Vector3(...preset.target);
    const dir = basePos.clone().sub(target);
    const baseLength = dir.length() || 4.8;
    const nextLength = Math.max(2.6, Math.min(8.5, baseLength + zoomDistanceOffset));
    dir.normalize().multiplyScalar(nextLength);

    desiredTargetRef.current.copy(target);
    desiredPosRef.current.copy(target).add(dir);

    if (prefersReducedMotion) {
      camera.position.copy(desiredPosRef.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredTargetRef.current);
        controlsRef.current.update();
      }
      transitioningRef.current = false;
      invalidate();
      return;
    }

    transitioningRef.current = true;
    invalidate();
  }, [cameraPreset, zoomDistanceOffset, resetSignal, prefersReducedMotion, camera, invalidate]);

  useFrame((_, delta) => {
    if (!transitioningRef.current) return;
    const step = 1 - Math.exp(-7 * Math.min(delta, 0.05));
    camera.position.lerp(desiredPosRef.current, step);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(desiredTargetRef.current, step);
      controlsRef.current.update();
    }

    const dist = camera.position.distanceTo(desiredPosRef.current);
    if (dist < 0.025) {
      camera.position.copy(desiredPosRef.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredTargetRef.current);
        controlsRef.current.update();
      }
      transitioningRef.current = false;
    }
    invalidate();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableZoom
      enableRotate
      enableDamping={!prefersReducedMotion}
      dampingFactor={0.08}
      rotateSpeed={0.75}
      zoomSpeed={0.85}
      minDistance={2.6}
      maxDistance={8.5}
      minPolarAngle={0.22}
      maxPolarAngle={Math.PI / 2 - 0.05}
      onStart={() => {
        transitioningRef.current = false;
      }}
      onChange={() => invalidate()}
    />
  );
}
