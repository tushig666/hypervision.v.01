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
 * REAL-WORLD ANCHOR REFERENCE TABLE (Meters)
 * Head width: ~0.25m, Palm width: ~0.18m, Torso: ~0.5m
 */
const ANCHOR_REFERENCE_MAP: Record<string, number> = {
  head: 0.25,
  hand: 0.18,
  left_hand: 0.18,
  right_hand: 0.18,
  back: 0.5,
  body: 0.5,
  world: 1.0,
  default: 0.25
};

/**
 * AssetAttachment Component.
 * Implements deterministic geometry-based scaling.
 */
export function AssetAttachment({ effect, anchorData }: any) {
  const groupRef = useRef<THREE.Group>(null);
  const modelRef = useRef<THREE.Group>(null);
  const [model, setModel] = useState<THREE.Group | null>(null);
  const [loading, setLoading] = useState(true);
  const [modelMaxDim, setModelMaxDim] = useState(1);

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

          // 1. COMPUTE BOUNDING BOX FOR NORMALIZATION
          const box = new THREE.Box3().setFromObject(gltfScene);
          const size = new THREE.Vector3();
          box.getSize(size);
          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          
          setModelMaxDim(maxDim);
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
    
    // 2. APPLY STABILIZED LERP
    const isHand = effect.anchor.includes('hand');
    const lerpFactor = isHand ? 0.35 : 0.15;
    groupRef.current.position.lerp(targetPos, lerpFactor);
    
    // 3. DETERMINISTIC GEOMETRY-BASED SCALING
    // Formula: finalScale = anchorReferenceSize / modelMaxDimension
    const anchorRefSize = ANCHOR_REFERENCE_MAP[effect.anchor] || ANCHOR_REFERENCE_MAP.default;
    
    // For procedural meshes, we use the blueprint's baseScale as the dimension
    const currentMaxDim = model ? modelMaxDim : (blueprint.baseScale || 1.0);
    
    let computedScale = anchorRefSize / currentMaxDim;

    // 4. SAFETY CLAMP
    computedScale = Math.min(Math.max(computedScale, 0.3), 5.0);

    // Apply to main group
    groupRef.current.scale.setScalar(computedScale);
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
      
      {/* High-fidelity Layer: Asset Model */}
      {model && (
        <group ref={modelRef}>
          <primitive object={model} />
        </group>
      )}
    </group>
  );
}
