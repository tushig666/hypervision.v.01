'use client';

import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { resolveAsset, getBlueprint } from '@/engine/assets/assetResolver';
import { ProceduralMesh } from '@/engine/assets/proceduralMesh';
import { resolveAnchor } from '@/engine/anchors/anchorResolver';
import * as THREE from 'three';
import { GLTFLoader } from 'three-stdlib';

const loader = new GLTFLoader();
const cache = new Map<string, THREE.Group>();

/**
 * AssetAttachment Component.
 * Implements Smart Spatial Scaling and Adaptive Stickiness.
 */
export function AssetAttachment({ effect, anchorData }: any) {
  const groupRef = useRef<THREE.Group>(null);
  const modelRef = useRef<THREE.Group>(null);
  const [model, setModel] = useState<THREE.Group | null>(null);
  const [loading, setLoading] = useState(true);
  const [normalizationFactor, setNormalizationFactor] = useState(1);

  const blueprint = useMemo(() => effect.procedural || getBlueprint(effect.name), [effect]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await resolveAsset(effect.name);
        if (res.url && mounted) {
          let gltfScene: THREE.Group;
          if (cache.has(res.url)) {
            gltfScene = cache.get(res.url)!.clone();
          } else {
            const gltf = await loader.loadAsync(res.url);
            cache.set(res.url, gltf.scene);
            gltfScene = gltf.scene.clone();
          }

          // GLB NORMALIZATION LOGIC
          // Compute bounding box to ensure model is unit-sized before semantic scaling
          const box = new THREE.Box3().setFromObject(gltfScene);
          const size = new THREE.Vector3();
          box.getSize(size);
          const maxDim = Math.max(size.x, size.y, size.z);
          const factor = 1.0 / (maxDim || 1);
          
          setNormalizationFactor(factor);
          setModel(gltfScene);
        }
      } catch (e) {
        console.warn("Asset Resolution Failed:", effect.name);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [effect.name]);

  useFrame(() => {
    if (!groupRef.current) return;
    
    // 1. RESOLVE SPATIAL POSITION
    const targetPos = resolveAnchor(effect.anchor, anchorData);
    
    // 2. ADAPTIVE STICKINESS (Lerp)
    // Head: 0.15 (Stable), Hand: 0.35 (Fast)
    const isHand = effect.anchor.includes('hand');
    const lerpFactor = isHand ? 0.35 : 0.15;
    groupRef.current.position.lerp(targetPos, lerpFactor);
    
    // 3. SMART SCALING FORMULA
    // scale = baseScale * effectIntensity * distanceCompensation
    const baseScale = effect.params.scale || blueprint.baseScale || 1.0;
    const intensity = effect.params.intensity || 1.0;
    
    // Distance Factor: Compensate for perspective (landmarks at z move towards camera)
    // Landmark z is normalized, we use its world z as a heuristic
    const depthCompensation = Math.max(0.5, 1.0 + (targetPos.z * 0.1));
    const finalScale = baseScale * intensity * depthCompensation;

    // Apply to group (procedural or container)
    groupRef.current.scale.setScalar(finalScale);

    // If model exists, apply normalization factor internally
    if (modelRef.current) {
      modelRef.current.scale.setScalar(normalizationFactor);
    }
  });

  return (
    <group ref={groupRef}>
      {/* Visual Guarantee Layer: Immediate procedural fallback */}
      <ProceduralMesh 
        fallback={blueprint} 
        color={effect.params.color} 
        isLoading={loading && !model}
        opacity={effect.params.opacity}
        glow={effect.params.glow}
      />
      
      {/* High-fidelity Layer: Normalized GLB Model */}
      {model && (
        <group ref={modelRef}>
          <primitive object={model} />
        </group>
      )}
    </group>
  );
}
