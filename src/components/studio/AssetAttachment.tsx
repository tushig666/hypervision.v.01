'use client';

import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { resolveAsset, getBlueprint } from '@/engine/assets/assetResolver';
import { ProceduralMesh } from '@/engine/assets/proceduralMesh';
import { resolveAnchor } from '@/engine/anchors/anchorResolver';
import * as THREE from 'three';
import { GLTFLoader } from 'three-stdlib';

const loader = new GLTFLoader();
const cache = new Map<string, THREE.Group>();

/**
 * AssetAttachment Component.
 * Implements Dual-Layer Scaling: World Scale + Perceptual Multiplier + User Override.
 */
export function AssetAttachment({ effect, anchorData }: any) {
  const { camera } = useThree();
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

          // 1. WORLD SCALE CALCULATION
          gltfScene.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(gltfScene);
          const size = new THREE.Vector3();
          box.getSize(size);
          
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
    const isHand = effect.anchor.includes('hand');
    const lerpFactor = isHand ? 0.35 : 0.15;
    groupRef.current.position.lerp(targetPos, lerpFactor);
    
    // 2. WORLD SCALE (Geometric Integrity)
    // We normalize the model so it fits within a 1-unit cube, then apply multipliers.
    const currentMaxDim = model ? modelMaxDim : (blueprint.baseScale || 1.0);
    const worldScale = 1.0 / currentMaxDim;

    // 3. SEMANTIC SCALE (Contextual Proportion)
    const semanticScale = blueprint.semanticScale || 1.0;

    // 4. DISTANCE STABILITY (Maintain visual presence across depth)
    const dist = camera.position.distanceTo(groupRef.current.position);
    const distanceFactor = Math.max(dist / 5, 0.5);

    // 5. USER SCALE OVERRIDE (Manual Control)
    const userScale = effect.params.scale ?? 1.0;

    // 6. COMPOSITE FINAL SCALE
    let finalScale = worldScale * semanticScale * distanceFactor * userScale;
    
    // Safety clamp to prevent rendering collapse or massive occlusion
    finalScale = Math.min(Math.max(finalScale, 0.1), 10.0);

    groupRef.current.scale.setScalar(finalScale);
  });

  return (
    <group ref={groupRef}>
      {/* Procedural Fallback Layer */}
      <ProceduralMesh 
        fallback={blueprint} 
        color={effect.params.color} 
        isLoading={loading && !model}
        opacity={effect.params.opacity}
        glow={effect.params.glow}
      />
      
      {/* High-Fidelity GLB Layer */}
      {model && (
        <group ref={modelRef}>
          <primitive object={model} />
        </group>
      )}
    </group>
  );
}
