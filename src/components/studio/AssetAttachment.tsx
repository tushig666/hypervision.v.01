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
 * Restored for Natural Proportions and High-Visibility Scaling.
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

          // GLB NORMALIZATION (Target: Unit 1.0)
          // We normalize only to provide a predictable base for semantic multipliers.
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
    
    // 2. ADAPTIVE STICKINESS
    const isHand = effect.anchor.includes('hand');
    const lerpFactor = isHand ? 0.35 : 0.15;
    groupRef.current.position.lerp(targetPos, lerpFactor);
    
    // 3. REBALANCED SCALE PIPELINE
    // finalScale = baseScale × intensity
    // CLAMP: Never collapse below visibility threshold
    const baseScale = effect.params.scale || blueprint.baseScale || 1.0;
    const intensity = effect.params.intensity || 1.0;
    
    // Simplified scaling formula to prevent collapsed dimensions
    const finalScale = Math.max(0.3, baseScale * intensity);

    // Apply to main group
    groupRef.current.scale.setScalar(finalScale);

    // If GLB model exists, apply the normalization factor internally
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