
'use client';

import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { resolveAsset, getBlueprint } from '@/engine/assets/assetResolver';
import { ProceduralMesh } from '@/engine/assets/proceduralMesh';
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
    const target = anchorData && anchorData.confidence > 0.2 ? 
      new THREE.Vector3(anchorData.x, anchorData.y, anchorData.z) : 
      new THREE.Vector3(0, 0, 0);
    
    groupRef.current.position.lerp(target, 0.2);
    if (!anchorData || anchorData.confidence < 0.2) {
      groupRef.current.rotation.y += 0.01;
    }
  });

  return (
    <group ref={groupRef}>
      {/* ALWAYS RENDER SOMETHING: Procedural as base layer */}
      <ProceduralMesh 
        fallback={initialBlueprint} 
        color={effect.params.color} 
        isLoading={loading && !model}
      />
      {/* LAYERED GLB: Render on top if available */}
      {model && <primitive object={model} />}
    </group>
  );
}
