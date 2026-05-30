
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
 * Pins a 3D effect to a tracked human landmark with perfect stickiness.
 */
export function AssetAttachment({ effect, anchorData }: any) {
  const groupRef = useRef<THREE.Group>(null);
  const [model, setModel] = useState<THREE.Group | null>(null);
  const [loading, setLoading] = useState(true);

  const initialBlueprint = useMemo(() => effect.procedural || getBlueprint(effect.name), [effect]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await resolveAsset(effect.name);
        if (res.url && mounted) {
          if (cache.has(res.url)) {
            setModel(cache.get(res.url)!.clone());
          } else {
            const gltf = await loader.loadAsync(res.url);
            cache.set(res.url, gltf.scene);
            if (mounted) setModel(gltf.scene.clone());
          }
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
    
    // 2. ADAPTIVE LERPING (Stickiness System)
    // Faster lerping for hands (0.35) to prevent lag.
    // Slower lerping for head (0.2) to prevent jitter.
    const isHand = effect.anchor.includes('hand');
    const lerpFactor = isHand ? 0.35 : 0.2;
    
    groupRef.current.position.lerp(targetPos, lerpFactor);
    
    // 3. STABILIZATION
    if (!anchorData || anchorData.confidence < 0.4) {
      // Idle animation when tracking is lost
      groupRef.current.rotation.y += 0.01;
    } else {
      // Face objects toward center slightly for better visibility
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, 0, 0.1);
    }
  });

  return (
    <group ref={groupRef}>
      {/* 
        VISUAL GUARANTEE: 
        Always render procedural mesh while loading or as fallback. 
      */}
      <ProceduralMesh 
        fallback={initialBlueprint} 
        color={effect.params.color} 
        isLoading={loading && !model}
      />
      {/* High-fidelity GLB model */}
      {model && <primitive object={model} />}
    </group>
  );
}
