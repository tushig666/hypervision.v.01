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
        console.warn("Model Resolution Failed:", effect.name);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [effect.name]);

  useFrame(() => {
    if (!groupRef.current) return;
    
    // RESOLVE SPATIAL POSITION WITH FALLBACK GUARANTEE
    const target = resolveAnchor(effect.anchor, anchorData);
    
    // SMOOTHING (LERP)
    groupRef.current.position.lerp(target, 0.15);
    
    // IDLE ROTATION IF TRACKING IS LOST
    if (!anchorData || anchorData.confidence < 0.2) {
      groupRef.current.rotation.y += 0.01;
    }
  });

  return (
    <group ref={groupRef}>
      <ProceduralMesh 
        fallback={initialBlueprint} 
        color={effect.params.color} 
        isLoading={loading && !model}
      />
      {model && <primitive object={model} />}
    </group>
  );
}
