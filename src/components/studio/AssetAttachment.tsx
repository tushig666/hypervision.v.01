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
 * DETERMINISTIC AR REFERENCE TABLE (Meters)
 * Based on average human anthropometric data.
 */
const ANCHOR_REFERENCE_MAP: Record<string, number> = {
  head: 0.25,      // Head width
  hand: 0.18,      // Palm width
  left_hand: 0.18,
  right_hand: 0.18,
  back: 0.5,       // Upper torso width
  body: 0.5,
  world: 1.0,
  default: 0.25
};

/**
 * AssetAttachment Component.
 * Implements deterministic geometry-based scaling for GLB and Procedural assets.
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

          // CRITICAL: Ensure world matrix is updated before measurement
          // This handles nested transforms in complex models like wings/crowns
          gltfScene.updateMatrixWorld(true);
          
          const box = new THREE.Box3().setFromObject(gltfScene);
          const size = new THREE.Vector3();
          box.getSize(size);
          
          // Calculate max dimension across all axes for proportional normalization
          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          
          if (mounted) {
            setModelMaxDim(maxDim);
            setModel(gltfScene);
          }
        }
      } catch (e) {
        console.warn("[AssetAttachment] Model Load Failed:", effect.name);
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
    
    // 2. APPLY STABILIZED LERP (Head is stickier, hands are faster)
    const isHand = effect.anchor.includes('hand');
    const lerpFactor = isHand ? 0.35 : 0.15;
    groupRef.current.position.lerp(targetPos, lerpFactor);
    
    // 3. DETERMINISTIC GEOMETRY SCALING
    // Formula: finalScale = anchorReferenceSize / modelMaxDimension
    const anchorRefSize = ANCHOR_REFERENCE_MAP[effect.anchor] || ANCHOR_REFERENCE_MAP.default;
    
    // Use blueprint baseScale for procedural, or calculated maxDim for GLB
    const currentMaxDim = model ? modelMaxDim : (blueprint.baseScale || 1.0);
    
    let computedScale = anchorRefSize / currentMaxDim;

    // 4. SAFETY CLAMP (Prevent collapse or explosion)
    computedScale = Math.min(Math.max(computedScale, 0.3), 5.0);

    groupRef.current.scale.setScalar(computedScale);
  });

  return (
    <group ref={groupRef}>
      {/* Layer 1: Immediate procedural fallback (Guarantees no empty scene) */}
      <ProceduralMesh 
        fallback={blueprint} 
        color={effect.params.color} 
        isLoading={loading && !model}
        opacity={effect.params.opacity}
        glow={effect.params.glow}
      />
      
      {/* Layer 2: High-fidelity GLB (Replaces fallback once loaded) */}
      {model && (
        <group ref={modelRef}>
          <primitive object={model} />
        </group>
      )}
    </group>
  );
}
