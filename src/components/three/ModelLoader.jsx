import { useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

function disposeObjectResources(root) {
  if (!root || typeof root.traverse !== 'function') return;
  root.traverse((child) => {
    if (!child.isMesh) return;
    child.geometry?.dispose?.();
    const materials = Array.isArray(child.material)
      ? child.material
      : [child.material];
    materials.forEach((mat) => {
      if (!mat) return;
      Object.keys(mat).forEach((prop) => {
        const value = mat[prop];
        if (value && typeof value === 'object' && value.isTexture) {
          value.dispose?.();
        }
      });
      mat.dispose?.();
    });
  });
}

/**
 * Loads an authentic verified GLB/GLTF vehicle asset, centers and scales it
 * safely onto the showroom plinth, applies verified color overrides if present,
 * and explicitly frees GPU geometries/materials/textures on unmount.
 */
export function ModelLoader({
  modelUrl,
  targetScale = 3.4,
  activeColor = null,
  castShadows = true,
  onLoaded,
}) {
  const gltf = useGLTF(modelUrl);
  const { invalidate } = useThree();

  const preparedScene = useMemo(() => {
    if (!gltf?.scene) return null;
    const cloned = gltf.scene.clone(true);

    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxAxis = Math.max(size.x, size.y, size.z) || 1;
    const uniformScale = targetScale / maxAxis;
    cloned.scale.setScalar(uniformScale);

    // Recompute bounds after scaling so tires rest flush at y = 0
    const scaledBox = new THREE.Box3().setFromObject(cloned);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);
    cloned.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);

    cloned.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = Boolean(castShadows);
        node.receiveShadow = Boolean(castShadows);
      }
    });

    return cloned;
  }, [gltf, targetScale, castShadows]);

  // Apply paint material variation ONLY when the asset explicitly lists targetMaterials
  useEffect(() => {
    if (!preparedScene || !activeColor?.hex || !Array.isArray(activeColor.targetMaterials)) {
      return;
    }
    const targets = new Set(
      activeColor.targetMaterials.map((name) => String(name).toLowerCase())
    );
    if (targets.size === 0) return;

    preparedScene.traverse((node) => {
      if (!node.isMesh || !node.material) return;
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      mats.forEach((mat) => {
        if (!mat?.name) return;
        if (targets.has(String(mat.name).toLowerCase()) && mat.color?.set) {
          mat.color.set(activeColor.hex);
          mat.needsUpdate = true;
        }
      });
    });
    invalidate();
  }, [preparedScene, activeColor, invalidate]);

  useEffect(() => {
    if (preparedScene) {
      onLoaded?.();
      invalidate();
    }
    return () => {
      if (preparedScene) {
        disposeObjectResources(preparedScene);
      }
    };
  }, [preparedScene, onLoaded, invalidate]);

  useEffect(() => {
    return () => {
      try {
        useGLTF.clear(modelUrl);
      } catch {
        // Ignore clear errors if cache entry was already evicted
      }
    };
  }, [modelUrl]);

  if (!preparedScene) return null;
  return <primitive object={preparedScene} dispose={null} />;
}
