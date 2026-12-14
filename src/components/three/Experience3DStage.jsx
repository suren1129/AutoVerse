import { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

const CAMERA_TARGETS = {
  car: {
    cabin: { pos: [-0.3, 0.9, 0.14], target: [-0.14, 0.78, 2.3] },
    front: { pos: [2.45, 1.28, 5.1], target: [0, 0.48, 0.1] },
    orbit360: { pos: [4.2, 1.52, 3.6], target: [0, 0.48, 0] },
    rear: { pos: [-2.35, 1.25, -5.0], target: [0, 0.48, -0.1] },
  },
  bike: {
    cabin: { pos: [0, 1.08, -0.24], target: [0, 0.82, 2.3] },
    front: { pos: [1.9, 1.08, 3.85], target: [0, 0.56, 0.1] },
    orbit360: { pos: [3.2, 1.32, 2.8], target: [0, 0.56, 0] },
    rear: { pos: [-1.8, 1.05, -3.75], target: [0, 0.56, -0.1] },
  },
};

function WheelAssembly({ position, radius = 0.34, width = 0.24, glowIntensity = 0.6 }) {
  return (
    <group position={position} rotation={[0, 0, Math.PI / 2]}>
      <mesh castShadow>
        <cylinderGeometry args={[radius, radius, width, 28]} />
        <meshStandardMaterial color="#0d0f14" roughness={0.82} metalness={0.18} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[radius * 0.68, radius * 0.68, width + 0.015, 20]} />
        <meshStandardMaterial color="#384152" roughness={0.28} metalness={0.88} />
      </mesh>
      <mesh position={[0, width * 0.44, radius * 0.34]}>
        <boxGeometry args={[0.08, 0.04, 0.12]} />
        <meshStandardMaterial
          color="#dc2626"
          emissive="#ef4444"
          emissiveIntensity={glowIntensity}
          roughness={0.35}
        />
      </mesh>
    </group>
  );
}

function CarShowcaseMesh({ ignited, rpmRatio, isCabinView }) {
  const lightIntensity = ignited ? 1.8 + rpmRatio * 1.4 : 0.45;
  const tailIntensity = ignited ? 2.4 + rpmRatio * 1.2 : 0.5;
  const wheelSpinRef = useRef([]);

  useFrame((_, delta) => {
    if (!ignited || isCabinView) return;
    wheelSpinRef.current.forEach((mesh) => {
      if (mesh) mesh.rotation.x += delta * (0.4 + rpmRatio * 2.2);
    });
  });

  return (
    <group position={[0, 0, 0]}>
      {/* Lower Chassis & Splitter */}
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.88, 0.16, 4.35]} />
        <meshStandardMaterial color="#0b0d12" roughness={0.45} metalness={0.7} />
      </mesh>

      {/* Main Sculpted GT Body */}
      <mesh position={[0, 0.48, 0.04]} castShadow receiveShadow>
        <boxGeometry args={[1.84, 0.36, 4.18]} />
        <meshStandardMaterial color="#232b3a" roughness={0.22} metalness={0.86} />
      </mesh>

      {/* Hood Wedge & Front Nose */}
      <mesh position={[0, 0.56, 1.35]} rotation={[0.1, 0, 0]} castShadow>
        <boxGeometry args={[1.68, 0.18, 1.45]} />
        <meshStandardMaterial color="#2a3345" roughness={0.2} metalness={0.88} />
      </mesh>

      {/* Signature Crimson Shoulder Accent Line */}
      <mesh position={[-0.925, 0.54, 0.04]}>
        <boxGeometry args={[0.015, 0.03, 3.6]} />
        <meshStandardMaterial color="#dc2626" emissive="#ef4444" emissiveIntensity={ignited ? 0.75 : 0.2} />
      </mesh>
      <mesh position={[0.925, 0.54, 0.04]}>
        <boxGeometry args={[0.015, 0.03, 3.6]} />
        <meshStandardMaterial color="#dc2626" emissive="#ef4444" emissiveIntensity={ignited ? 0.75 : 0.2} />
      </mesh>

      {/* Rear Haunch Deck & Active Spoiler */}
      <mesh position={[0, 0.66, -1.55]} rotation={[-0.08, 0, 0]} castShadow>
        <boxGeometry args={[1.72, 0.16, 1.05]} />
        <meshStandardMaterial color="#181e29" roughness={0.22} metalness={0.88} />
      </mesh>
      <mesh position={[0, 0.88, -1.96]} castShadow>
        <boxGeometry args={[1.68, 0.04, 0.22]} />
        <meshStandardMaterial color="#0e1118" roughness={0.3} metalness={0.85} />
      </mesh>
      <mesh position={[-0.55, 0.78, -1.94]}>
        <boxGeometry args={[0.05, 0.18, 0.08]} />
        <meshStandardMaterial color="#11151d" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0.55, 0.78, -1.94]}>
        <boxGeometry args={[0.05, 0.18, 0.08]} />
        <meshStandardMaterial color="#11151d" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Fastback Glass Canopy */}
      <mesh position={[0, 0.92, -0.18]} castShadow>
        <boxGeometry args={[1.44, 0.38, 1.88]} />
        <meshPhysicalMaterial
          color="#0a1019"
          roughness={0.08}
          metalness={0.3}
          transmission={0.55}
          transparent
          opacity={isCabinView ? 0.22 : 0.78}
        />
      </mesh>

      {/* Cabin Interior: Sport Steering Wheel & Glowing Cluster */}
      <group position={[-0.28, 0.74, 0.56]}>
        <mesh rotation={[0.25, 0, 0]}>
          <torusGeometry args={[0.145, 0.022, 12, 28]} />
          <meshStandardMaterial color="#12161f" roughness={0.55} metalness={0.4} />
        </mesh>
        <mesh position={[0, -0.02, 0.02]} rotation={[0.25, 0, 0]}>
          <boxGeometry args={[0.1, 0.06, 0.03]} />
          <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={ignited ? 1.1 : 0.25} />
        </mesh>
      </group>

      {/* Cabin Digital Instrument Gauge Strip */}
      <mesh position={[-0.28, 0.8, 0.78]} rotation={[-0.2, 0, 0]}>
        <boxGeometry args={[0.36, 0.1, 0.02]} />
        <meshStandardMaterial
          color={ignited ? '#ef4444' : '#1e293b'}
          emissive={ignited ? '#f87171' : '#38bdf8'}
          emissiveIntensity={ignited ? 1.5 + rpmRatio : 0.35}
        />
      </mesh>

      {/* Dual LED Front Headlights */}
      <mesh position={[-0.64, 0.5, 2.13]}>
        <boxGeometry args={[0.36, 0.06, 0.04]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#e0f2fe"
          emissiveIntensity={lightIntensity * 1.4}
        />
      </mesh>
      <mesh position={[0.64, 0.5, 2.13]}>
        <boxGeometry args={[0.36, 0.06, 0.04]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#e0f2fe"
          emissiveIntensity={lightIntensity * 1.4}
        />
      </mesh>
      {/* Front Studio Floor Light Pool */}
      <mesh position={[0, 0.008, 3.65]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.6, 3.1]} />
        <meshBasicMaterial
          color="#bae6fd"
          transparent
          opacity={ignited ? 0.16 + rpmRatio * 0.1 : 0.03}
        />
      </mesh>

      {/* Rear Crimson Full-Width Taillight Bar + Exhaust Tips */}
      <mesh position={[0, 0.56, -2.1]}>
        <boxGeometry args={[1.64, 0.055, 0.04]} />
        <meshStandardMaterial
          color="#ef4444"
          emissive="#dc2626"
          emissiveIntensity={tailIntensity}
        />
      </mesh>
      <mesh position={[-0.48, 0.25, -2.13]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.12, 16]} />
        <meshStandardMaterial
          color="#94a3b8"
          emissive="#ef4444"
          emissiveIntensity={ignited ? 0.7 + rpmRatio * 0.9 : 0}
          metalness={0.9}
          roughness={0.2}
        />
      </mesh>
      <mesh position={[0.48, 0.25, -2.13]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.12, 16]} />
        <meshStandardMaterial
          color="#94a3b8"
          emissive="#ef4444"
          emissiveIntensity={ignited ? 0.7 + rpmRatio * 0.9 : 0}
          metalness={0.9}
          roughness={0.2}
        />
      </mesh>

      {/* Four Wheel Assemblies */}
      <WheelAssembly position={[-0.92, 0.34, 1.32]} glowIntensity={ignited ? 1.1 : 0.4} />
      <WheelAssembly position={[0.92, 0.34, 1.32]} glowIntensity={ignited ? 1.1 : 0.4} />
      <WheelAssembly position={[-0.92, 0.34, -1.28]} glowIntensity={ignited ? 1.1 : 0.4} />
      <WheelAssembly position={[0.92, 0.34, -1.28]} glowIntensity={ignited ? 1.1 : 0.4} />
    </group>
  );
}

function BikeShowcaseMesh({ ignited, rpmRatio }) {
  const lightIntensity = ignited ? 2.1 + rpmRatio * 1.4 : 0.5;
  const tailIntensity = ignited ? 2.5 + rpmRatio * 1.1 : 0.5;

  return (
    <group position={[0, 0, 0]}>
      {/* Twin Wheels */}
      <group position={[0, 0.33, 0.92]} rotation={[0, 0, Math.PI / 2]}>
        <mesh castShadow>
          <torusGeometry args={[0.28, 0.075, 16, 36]} />
          <meshStandardMaterial color="#0b0d12" roughness={0.82} metalness={0.2} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.2, 0.2, 0.06, 20]} />
          <meshStandardMaterial color="#475569" metalness={0.88} roughness={0.25} />
        </mesh>
      </group>
      <group position={[0, 0.34, -0.92]} rotation={[0, 0, Math.PI / 2]}>
        <mesh castShadow>
          <torusGeometry args={[0.29, 0.09, 16, 36]} />
          <meshStandardMaterial color="#0b0d12" roughness={0.82} metalness={0.2} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.21, 0.21, 0.08, 20]} />
          <meshStandardMaterial color="#475569" metalness={0.88} roughness={0.25} />
        </mesh>
      </group>

      {/* Engine Block & Chassis */}
      <mesh position={[0, 0.46, 0.02]} castShadow>
        <boxGeometry args={[0.38, 0.36, 0.88]} />
        <meshStandardMaterial color="#1f2530" metalness={0.85} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.34, -0.48]} rotation={[-0.12, 0, 0]} castShadow>
        <boxGeometry args={[0.22, 0.1, 0.88]} />
        <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.25} />
      </mesh>

      {/* Sculpted Fuel Tank & Side Fairing */}
      <mesh position={[0, 0.78, 0.22]} rotation={[0.14, 0, 0]} castShadow>
        <boxGeometry args={[0.42, 0.26, 0.72]} />
        <meshStandardMaterial color="#1a1f29" metalness={0.88} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.64, 0.64]} rotation={[-0.25, 0, 0]} castShadow>
        <boxGeometry args={[0.44, 0.34, 0.72]} />
        <meshStandardMaterial color="#131720" metalness={0.86} roughness={0.22} />
      </mesh>

      {/* Crimson Tank Accent Trim */}
      <mesh position={[0, 0.91, 0.2]} rotation={[0.14, 0, 0]}>
        <boxGeometry args={[0.16, 0.02, 0.56]} />
        <meshStandardMaterial color="#dc2626" emissive="#ef4444" emissiveIntensity={ignited ? 0.65 : 0.15} />
      </mesh>

      {/* Tinted Aero Windscreen */}
      <mesh position={[0, 0.98, 0.68]} rotation={[-0.65, 0, 0]}>
        <boxGeometry args={[0.34, 0.34, 0.025]} />
        <meshPhysicalMaterial color="#090e18" roughness={0.08} transparent opacity={0.45} />
      </mesh>

      {/* Clip-On Handlebars & Glowing Rider TFT Cluster */}
      <mesh position={[0, 0.88, 0.44]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.016, 0.016, 0.68, 12]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.93, 0.52]} rotation={[-0.45, 0, 0]}>
        <boxGeometry args={[0.2, 0.11, 0.02]} />
        <meshStandardMaterial
          color={ignited ? '#ef4444' : '#1e293b'}
          emissive={ignited ? '#f87171' : '#38bdf8'}
          emissiveIntensity={ignited ? 1.6 + rpmRatio : 0.35}
        />
      </mesh>

      {/* Upside-Down Gold Front Forks */}
      <mesh position={[-0.12, 0.58, 0.72]} rotation={[-0.36, 0, 0]}>
        <cylinderGeometry args={[0.024, 0.02, 0.66, 12]} />
        <meshStandardMaterial color="#eab308" metalness={0.88} roughness={0.24} />
      </mesh>
      <mesh position={[0.12, 0.58, 0.72]} rotation={[-0.36, 0, 0]}>
        <cylinderGeometry args={[0.024, 0.02, 0.66, 12]} />
        <meshStandardMaterial color="#eab308" metalness={0.88} roughness={0.24} />
      </mesh>

      {/* Front LED DRL Headlight Fangs + Floor Beam */}
      <mesh position={[0, 0.7, 1.0]}>
        <boxGeometry args={[0.28, 0.07, 0.04]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#e0f2fe"
          emissiveIntensity={lightIntensity * 1.4}
        />
      </mesh>
      <mesh position={[0, 0.008, 2.65]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.5, 2.8]} />
        <meshBasicMaterial
          color="#bae6fd"
          transparent
          opacity={ignited ? 0.18 + rpmRatio * 0.1 : 0.03}
        />
      </mesh>

      {/* Saddle, Tail Section, Taillight Bar & Dual Exhausts */}
      <mesh position={[0, 0.72, -0.28]} rotation={[-0.08, 0, 0]}>
        <boxGeometry args={[0.3, 0.12, 0.55]} />
        <meshStandardMaterial color="#0f1218" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.84, -0.78]} rotation={[-0.24, 0, 0]} castShadow>
        <boxGeometry args={[0.24, 0.1, 0.62]} />
        <meshStandardMaterial color="#181e29" metalness={0.86} roughness={0.24} />
      </mesh>
      <mesh position={[0, 0.9, -1.08]}>
        <boxGeometry args={[0.2, 0.04, 0.04]} />
        <meshStandardMaterial
          color="#ef4444"
          emissive="#dc2626"
          emissiveIntensity={tailIntensity}
        />
      </mesh>
      <mesh position={[-0.22, 0.42, -0.74]} rotation={[1.38, 0, 0]}>
        <cylinderGeometry args={[0.048, 0.04, 0.56, 16]} />
        <meshStandardMaterial
          color="#94a3b8"
          emissive="#ef4444"
          emissiveIntensity={ignited ? 0.65 + rpmRatio : 0}
          metalness={0.92}
          roughness={0.18}
        />
      </mesh>
      <mesh position={[0.22, 0.42, -0.74]} rotation={[1.38, 0, 0]}>
        <cylinderGeometry args={[0.048, 0.04, 0.56, 16]} />
        <meshStandardMaterial
          color="#94a3b8"
          emissive="#ef4444"
          emissiveIntensity={ignited ? 0.65 + rpmRatio : 0}
          metalness={0.92}
          roughness={0.18}
        />
      </mesh>
    </group>
  );
}

function CameraChoreography({
  vehicleType,
  angleMode,
  prefersReducedMotion,
  isUserDraggingRef,
}) {
  const controlsRef = useRef(null);
  const { camera } = useThree();
  const orbitAngleRef = useRef(0.72);
  const desiredPos = useRef(new THREE.Vector3(3.6, 1.45, 3.2));
  const desiredTarget = useRef(new THREE.Vector3(0, 0.45, 0));

  const prevAngleRef = useRef(angleMode);

  useEffect(() => {
    const presetGroup = CAMERA_TARGETS[vehicleType] ?? CAMERA_TARGETS.car;
    const preset = presetGroup[angleMode] ?? presetGroup.front;
    desiredPos.current.set(...preset.pos);
    desiredTarget.current.set(...preset.target);

    const crossedCabinBoundary =
      (prevAngleRef.current === 'cabin' && angleMode !== 'cabin') ||
      (prevAngleRef.current !== 'cabin' && angleMode === 'cabin');
    prevAngleRef.current = angleMode;

    // Prevent OrbitControls from crossing target through hood when jumping between interior Cabin and exterior views
    if (prefersReducedMotion || crossedCabinBoundary) {
      camera.position.copy(desiredPos.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredTarget.current);
        controlsRef.current.update();
      }
    }
  }, [vehicleType, angleMode, prefersReducedMotion, camera]);

  useFrame((_, delta) => {
    if (isUserDraggingRef.current) return;

    if (angleMode === 'orbit360' && !prefersReducedMotion) {
      orbitAngleRef.current += delta * 0.52;
      const radius = vehicleType === 'bike' ? 3.8 : 5.2;
      const height = vehicleType === 'bike' ? 1.32 : 1.52;
      desiredPos.current.set(
        Math.sin(orbitAngleRef.current) * radius,
        height,
        Math.cos(orbitAngleRef.current) * radius
      );
      desiredTarget.current.set(0, vehicleType === 'bike' ? 0.56 : 0.48, 0);
    }

    const alpha = prefersReducedMotion ? 1 : 1 - Math.exp(-5.5 * Math.min(delta, 0.05));
    camera.position.lerp(desiredPos.current, alpha);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(desiredTarget.current, alpha);
      controlsRef.current.update();
    }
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
      minDistance={0.3}
      maxDistance={9.5}
      minPolarAngle={0.18}
      maxPolarAngle={Math.PI / 2 - 0.04}
      onStart={() => {
        isUserDraggingRef.current = true;
      }}
      onEnd={() => {
        isUserDraggingRef.current = false;
      }}
    />
  );
}

/**
 * Lazy-loaded Three.js 360° Car & Motorcycle Experience stage supporting
 * Inside Cabin/Cockpit, Front, Outside 360° Orbit, and Backside Rear views.
 */
export function Experience3DStage({
  vehicleType = 'car',
  angleMode = 'cabin',
  ignited = false,
  rpmRatio = 0,
  prefersReducedMotion = false,
}) {
  const isUserDraggingRef = useRef(false);

  return (
    <Canvas
      dpr={[1, 1.75]}
      shadows={!prefersReducedMotion}
      camera={{ position: [1.75, 0.96, 4.1], fov: 42, near: 0.08, far: 45 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      className="h-full w-full touch-none"
    >
      <color attach="background" args={['#06080d']} />
      <fog attach="fog" args={['#06080d', 8, 19]} />

      <ambientLight intensity={0.45} color="#cbd5e1" />
      <directionalLight
        position={[4.5, 6.2, 4.0]}
        intensity={ignited ? 1.65 : 1.1}
        color="#f8fafc"
        castShadow={!prefersReducedMotion}
      />
      <spotLight
        position={[-3.2, 2.8, 4.2]}
        angle={0.5}
        penumbra={0.85}
        intensity={ignited ? 2.6 : 1.1}
        color="#ef4444"
      />
      <directionalLight position={[-4.5, 3, -3.5]} intensity={0.75} color="#38bdf8" />

      <Environment resolution={64} frames={1}>
        <group rotation={[-Math.PI / 3, 0, 0]}>
          <Lightformer form="rect" intensity={2.3} color="#f8fafc" scale={[8, 2.2, 1]} position={[0, 5, -3]} />
          <Lightformer form="rect" intensity={1.5} color="#dc2626" scale={[6, 1.2, 1]} position={[-4, 2, 3]} />
          <Lightformer form="rect" intensity={1.2} color="#38bdf8" scale={[6, 1.2, 1]} position={[4, 2, 3]} />
        </group>
      </Environment>

      {/* Reflective Dark Showroom Floor & Glowing Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.004, 0]} receiveShadow>
        <circleGeometry args={[6.2, 64]} />
        <meshStandardMaterial color="#0b0e14" roughness={0.55} metalness={0.35} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
        <ringGeometry args={[2.55, 2.6, 72]} />
        <meshBasicMaterial
          color="#dc2626"
          transparent
          opacity={ignited ? 0.55 : 0.25}
        />
      </mesh>

      {vehicleType === 'bike' ? (
        <BikeShowcaseMesh ignited={ignited} rpmRatio={rpmRatio} />
      ) : (
        <CarShowcaseMesh
          ignited={ignited}
          rpmRatio={rpmRatio}
          isCabinView={angleMode === 'cabin'}
        />
      )}

      <CameraChoreography
        vehicleType={vehicleType}
        angleMode={angleMode}
        prefersReducedMotion={prefersReducedMotion}
        isUserDraggingRef={isUserDraggingRef}
      />
    </Canvas>
  );
}

export default Experience3DStage;
