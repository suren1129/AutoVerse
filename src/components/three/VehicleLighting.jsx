import { ContactShadows, Environment, Lightformer } from '@react-three/drei';

/**
 * Local procedural studio lighting rig — avoids external HDR network fetches
 * while delivering specular highlights, red showroom rim glow, and optional
 * ground contact shadows matched to the active device tier.
 */
export function VehicleLighting({ qualityConfig }) {
  const shadows = Boolean(qualityConfig?.shadows);
  const contactShadows = Boolean(qualityConfig?.contactShadows);
  const enableRimLight = Boolean(qualityConfig?.enableRimLight);
  const envResolution = qualityConfig?.envResolution ?? 64;

  return (
    <>
      <color attach="background" args={['#090b10']} />
      <fog attach="fog" args={['#090b10', 9, 20]} />

      <ambientLight intensity={0.42} color="#dce6f5" />

      <directionalLight
        position={[4.8, 6.4, 4.2]}
        intensity={1.5}
        color="#f8fafc"
        castShadow={shadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0004}
      />

      <directionalLight
        position={[-5, 3.2, -3.6]}
        intensity={0.75}
        color="#93c5fd"
      />

      {enableRimLight && (
        <spotLight
          position={[-3.2, 2.8, 4.4]}
          angle={0.45}
          penumbra={0.8}
          intensity={1.8}
          color="#ef4444"
        />
      )}

      {/* Local lightformer reflection box (zero external CDN requests) */}
      <Environment resolution={envResolution} frames={1}>
        <group rotation={[-Math.PI / 3, 0, 0]}>
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#f8fafc"
            scale={[8, 2.5, 1]}
            position={[0, 5, -3]}
          />
          <Lightformer
            form="rect"
            intensity={1.4}
            color="#dc2626"
            scale={[6, 1.2, 1]}
            position={[-4, 2, 3]}
          />
          <Lightformer
            form="rect"
            intensity={1.2}
            color="#38bdf8"
            scale={[6, 1.2, 1]}
            position={[4, 2, 3]}
          />
        </group>
      </Environment>

      {/* Studio turntable stage */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.004, 0]} receiveShadow={shadows}>
        <circleGeometry args={[5.5, 48]} />
        <meshStandardMaterial
          color="#0f1219"
          roughness={0.72}
          metalness={0.28}
        />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]}>
        <ringGeometry args={[2.5, 2.54, 64]} />
        <meshBasicMaterial color="#dc2626" transparent opacity={0.35} />
      </mesh>

      {contactShadows && (
        <ContactShadows
          position={[0, 0.002, 0]}
          opacity={0.55}
          scale={8}
          blur={2.1}
          far={2.4}
          resolution={256}
          frames={1}
        />
      )}
    </>
  );
}
