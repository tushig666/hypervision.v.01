
"use client";

import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Box, Torus, Cylinder, Plane, Cone } from '@react-three/drei';
import { VFXEffect, TrackingAnchor, ProceduralFallback } from '@/engine/types';
import { AssetMetadataExtended, searchHF } from '@/engine/assets/registry';
import * as THREE from 'three';
import { GLTFLoader } from 'three-stdlib';

interface AssetAttachmentProps {
  effect: VFXEffect;
  anchorData?: TrackingAnchor;
  asset: AssetMetadataExtended;
  debugMode: boolean;
}

/**
 * GLOBAL ASSET CACHE
 * Stores loaded THREE scenes to prevent redundant fetches.
 */
const assetCache = new Map<string, THREE.Group>();

/**
 * PROCEDURAL RENDERER
 * Renders primitive geometry based on semantic blueprints.
 * Guarantees visual output even without GLB assets.
 */
function ProceduralRenderer({ fallback, effect }: { fallback: ProceduralFallback, effect: VFXEffect }) {
  const meshRef = useRef<THREE.Group>(null);
  
  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const t = clock.getElapsedTime();

    if (fallback.modifiers.includes('rotation')) {
      meshRef.current.rotation.y += 0.02;
    }
    if (fallback.modifiers.includes('orbit')) {
      meshRef.current.rotation.z += 0.01;
      meshRef.current.position.y += Math.sin(t * 2) * 0.05;
    }
    if (fallback.modifiers.includes('animate') && fallback.shape === 'plane') {
      meshRef.current.rotation.y = Math.sin(t * 2) * 0.2;
    }
  });

  const material = (
    <meshBasicMaterial 
      color={effect.params.color || '#477aff'} 
      wireframe={!fallback.modifiers.includes('glow')}
      transparent
      opacity={effect.params.glow || 0.8}
      toneMapped={false}
      depthTest={false}
    />
  );

  return (
    <group ref={meshRef} position={fallback.anchorOffset} scale={fallback.scale}>
      {fallback.shape === 'torus' && (
        <>
          <Torus args={[0.3, 0.02, 16, 100]}>
            {material}
          </Torus>
          {fallback.modifiers.includes('spikes') && [0, 1, 2, 3, 4, 5].map(i => (
            <group key={i} rotation={[0, 0, (i / 6) * Math.PI * 2]}>
              <Cone args={[0.02, 0.1, 8]} position={[0, 0.35, 0]}>
                {material}
              </Cone>
            </group>
          ))}
        </>
      )}
      {fallback.shape === 'cylinder' && (
        <Cylinder args={[0.02, 0.02, 1, 16]}>
          {material}
        </Cylinder>
      )}
      {fallback.shape === 'plane' && (
        <group>
          <Plane args={[1, 2]} position={[0.6, 0, 0]} rotation={[0, -0.5, 0]}>
            {material}
          </Plane>
          <Plane args={[1, 2]} position={[-0.6, 0, 0]} rotation={[0, 0.5, 0]}>
            {material}
          </Plane>
        </group>
      )}
      {fallback.shape === 'box' && (
        <Box args={[0.5, 0.5, 0.5]}>
          {material}
        </Box>
      )}
      {/* Universal emergency primitive */}
      {(!fallback.shape || fallback.shape === 'custom') && (
        <Box args={[0.2, 0.2, 0.2]}>
          {material}
        </Box>
      )}
    </group>
  );
}

/**
 * HUGGING FACE LOADER
 * Asynchronously searches and loads models from the HF Hub.
 */
async function loadFromHF(query: string, loader: GLTFLoader): Promise<THREE.Group> {
  const url = await searchHF(query);
  if (!url) throw new Error(`HF Asset not found for: ${query}`);
  
  return new Promise((resolve, reject) => {
    loader.load(url, (gltf) => resolve(gltf.scene), undefined, reject);
  });
}

/**
 * ATOMIC ASSET RENDERER
 * Swaps between Procedural Blueprint and Production GLB.
 * IMPLEMENTS GLOBAL CACHING.
 */
function ModelRenderer({ asset, effect }: { asset: AssetMetadataExtended, effect: VFXEffect }) {
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');

  useEffect(() => {
    // 1. Check Global Cache first
    if (assetCache.has(asset.id)) {
      setScene(assetCache.get(asset.id)!);
      setStatus('success');
      return;
    }

    const loader = new GLTFLoader();
    let isMounted = true;

    const startLoading = async () => {
      setStatus('loading');
      try {
        let loadedScene: THREE.Group;

        // TIER 1/2: REGISTRY OR HF SEARCH
        if (asset.path) {
          loadedScene = await new Promise((res, rej) => {
            loader.load(asset.path!, (g) => res(g.scene), undefined, rej);
          });
        } else if (asset.isRemote) {
          loadedScene = await loadFromHF(asset.id, loader);
        } else {
          throw new Error("No path or remote flag");
        }

        if (isMounted) {
          // 2. Update Global Cache
          assetCache.set(asset.id, loadedScene);
          setScene(loadedScene);
          setStatus('success');
        }
      } catch (err) {
        if (isMounted) setStatus('error');
      }
    };

    startLoading();
    return () => { isMounted = false; };
  }, [asset.path, asset.id, asset.isRemote]);

  // If successfully loaded, return the GLB
  if (status === 'success' && scene) {
    // 3. Clone cached scene to allow unique instances
    const clone = scene.clone();
    clone.scale.set(...asset.scale);
    clone.rotation.set(...asset.rotationOffset);
    clone.position.set(...asset.positionOffset);
    
    clone.traverse((child: any) => {
      if (child instanceof THREE.Mesh) {
        child.material = new THREE.MeshBasicMaterial({
          color: effect.params.color || '#477aff',
          transparent: true,
          opacity: 0.8,
          wireframe: false,
          depthTest: false
        });
      }
    });
    return <primitive object={clone} />;
  }

  // FALLBACK GUARANTEE: Render procedural blueprint if GLB is loading or failed
  const proceduralData = asset.procedural || { 
    shape: 'box', 
    modifiers: ['glow', 'rotation'], 
    anchorOffset: [0,0,0], 
    scale: [0.3, 0.3, 0.3] 
  };

  return (
    <ProceduralRenderer 
      fallback={proceduralData} 
      effect={effect} 
    />
  );
}

export function AssetAttachment({ effect, anchorData, asset, debugMode }: AssetAttachmentProps) {
  const groupRef = useRef<THREE.Group>(null);
  
  useFrame(() => {
    if (!groupRef.current) return;
    
    const hasTracking = anchorData && anchorData.confidence > 0.3;

    if (hasTracking && anchorData) {
      groupRef.current.position.lerp(new THREE.Vector3(anchorData.x, anchorData.y, anchorData.z), 0.2);
      
      if (anchorData.rotation) {
        const targetQuat = new THREE.Quaternion(anchorData.rotation.x, anchorData.rotation.y, anchorData.rotation.z, anchorData.rotation.w);
        groupRef.current.quaternion.slerp(targetQuat, 0.2);
      }
    } else {
      // Diagnostic position at center - ALWAYS VISIBLE if tracking is lost
      groupRef.current.position.lerp(new THREE.Vector3(0, 0, 0), 0.1);
    }
    
    groupRef.current.visible = true; 
  });

  return (
    <group ref={groupRef}>
      <ModelRenderer asset={asset} effect={effect} />
    </group>
  );
}
