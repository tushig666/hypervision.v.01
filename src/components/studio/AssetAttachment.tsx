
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
 * SINGLETON ASSET LOADER
 * Handles caching and deduplication of network requests (Step 2 & 3).
 */
class AssetLoader {
  private static instance: AssetLoader;
  private loader: GLTFLoader;
  private cache: Map<string, THREE.Group>;
  private pending: Map<string, Promise<THREE.Group>>;

  private constructor() {
    this.loader = new GLTFLoader();
    this.cache = new Map();
    this.pending = new Map();
  }

  public static getInstance(): AssetLoader {
    if (!AssetLoader.instance) {
      AssetLoader.instance = new AssetLoader();
    }
    return AssetLoader.instance;
  }

  public async load(asset: AssetMetadataExtended): Promise<THREE.Group> {
    if (this.cache.has(asset.id)) {
      return this.cache.get(asset.id)!;
    }

    if (this.pending.has(asset.id)) {
      return this.pending.get(asset.id)!;
    }

    const fetchTask = this.fetchAsset(asset);
    this.pending.set(asset.id, fetchTask);

    try {
      const scene = await fetchTask;
      this.cache.set(asset.id, scene);
      return scene;
    } finally {
      this.pending.delete(asset.id);
    }
  }

  private async fetchAsset(asset: AssetMetadataExtended): Promise<THREE.Group> {
    let url = asset.path || '';
    
    if (asset.isRemote) {
      const hfUrl = await searchHF(asset.id);
      if (!hfUrl) throw new Error(`HF Search failed for ${asset.id}`);
      url = hfUrl;
    }

    if (!url) throw new Error(`No valid source for asset ${asset.id}`);

    return new Promise((resolve, reject) => {
      this.loader.load(url, (gltf) => resolve(gltf.scene), undefined, reject);
    });
  }
}

const globalLoader = AssetLoader.getInstance();

/**
 * PROCEDURAL RENDERER
 * Guaranteed visual output for missing assets.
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
      {(!fallback.shape || fallback.shape === 'custom') && (
        <Box args={[0.2, 0.2, 0.2]}>
          {material}
        </Box>
      )}
    </group>
  );
}

/**
 * ATOMIC ASSET RENDERER
 * Swaps between Procedural Blueprint and Production GLB.
 * Deduplicates fetches via Singleton AssetLoader.
 */
function ModelRenderer({ asset, effect }: { asset: AssetMetadataExtended, effect: VFXEffect }) {
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');

  useEffect(() => {
    let isMounted = true;

    const startLoading = async () => {
      // Step 1: Check if this asset even has a GLB path or HF flag
      if (!asset.path && !asset.isRemote) {
        if (isMounted) setStatus('error');
        return;
      }

      setStatus('loading');
      try {
        const loadedScene = await globalLoader.load(asset);
        if (isMounted) {
          setScene(loadedScene);
          setStatus('success');
        }
      } catch (err) {
        if (isMounted) setStatus('error');
      }
    };

    startLoading();
    return () => { isMounted = false; };
  }, [asset.id, asset.path, asset.isRemote]);

  // If successfully loaded, return the GLB
  if (status === 'success' && scene) {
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

  // FALLBACK GUARANTEE: Render procedural blueprint while loading or on failure
  const proceduralData = asset.procedural || { 
    shape: 'box', 
    modifiers: ['glow', 'rotation'], 
    anchorOffset: [0,0,0], 
    scale: [0.3, 0.3, 0.3] 
  };

  return <ProceduralRenderer fallback={proceduralData} effect={effect} />;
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
