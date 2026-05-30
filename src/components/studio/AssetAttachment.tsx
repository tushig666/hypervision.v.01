'use client';

import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { resolveAsset, ResolutionResult } from '@/engine/assets/assetResolver';
import { ProceduralMesh } from '@/engine/assets/proceduralMesh';
import { VFXEffect, TrackingAnchor } from '@/engine/types';
import * as THREE from 'three';
import { GLTFLoader } from 'three-stdlib';

interface AssetAttachmentProps {
  effect: VFXEffect;
  anchorData?: TrackingAnchor;
  debugMode: boolean;
}

/**
 * SINGLETON MODEL CACHE
 * Deduplicates network requests and stores THREE objects.
 */
class GlobalModelCache {
  private static instance: GlobalModelCache;
  private cache: Map<string, THREE.Group> = new Map();
  private pending: Map<string, Promise<THREE.Group>> = new Map();
  private loader = new GLTFLoader();

  public static getInstance() {
    if (!GlobalModelCache.instance) GlobalModelCache.instance = new GlobalModelCache();
    return GlobalModelCache.instance;
  }

  public async fetch(url: string): Promise<THREE.Group> {
    if (this.cache.has(url)) return this.cache.get(url)!;
    if (this.pending.has(url)) return this.pending.get(url)!;

    const task = new Promise<THREE.Group>((resolve, reject) => {
      this.loader.load(url, (gltf) => {
        this.cache.set(url, gltf.scene);
        this.pending.delete(url);
        resolve(gltf.scene);
      }, undefined, (err) => {
        this.pending.delete(url);
        reject(err);
      });
    });

    this.pending.set(url, task);
    return task;
  }
}

const modelCache = GlobalModelCache.getInstance();

export function AssetAttachment({ effect, anchorData, debugMode }: AssetAttachmentProps) {
  const groupRef = useRef<THREE.Group>(null);
  
  // PRE-INITIALIZE WITH PROCEDURAL DATA FROM EFFECT STATE IF AVAILABLE
  const [resolution, setResolution] = useState<ResolutionResult | null>(effect.procedural ? {
    url: null,
    procedural: effect.procedural,
    type: 'procedural'
  } : null);
  
  const [model, setModel] = useState<THREE.Group | null>(null);
  const [loading, setLoading] = useState(true);

  // RESOLUTION LIFECYCLE
  useEffect(() => {
    let isMounted = true;
    
    const resolve = async () => {
      setLoading(true);
      try {
        const res = await resolveAsset(effect.name);
        if (!isMounted) return;
        
        setResolution(res);

        if (res.url) {
          try {
            const loadedModel = await modelCache.fetch(res.url);
            if (isMounted) {
              setModel(loadedModel.clone());
            }
          } catch (err) {
            console.warn(`[AssetAttachment] Failed to load GLB for ${effect.name}, falling back to procedural.`);
          }
        }
      } catch (err) {
        console.error(`[AssetAttachment] Resolution failure for ${effect.name}`);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    resolve();
    return () => { isMounted = false; };
  }, [effect.name]);

  // TRACKING LERP
  useFrame(() => {
    if (!groupRef.current) return;
    
    // Safety check for invalid positions
    const targetX = anchorData?.x ?? 0;
    const targetY = anchorData?.y ?? 0;
    const targetZ = anchorData?.z ?? 0;
    
    const hasTracking = anchorData && anchorData.confidence > 0.25;

    if (hasTracking) {
      groupRef.current.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), 0.3);
      
      if (anchorData.rotation) {
        const targetQuat = new THREE.Quaternion(anchorData.rotation.x, anchorData.rotation.y, anchorData.rotation.z, anchorData.rotation.w);
        groupRef.current.quaternion.slerp(targetQuat, 0.25);
      }
    } else {
      // Return to screen center (Spatial Beacon mode)
      groupRef.current.position.lerp(new THREE.Vector3(0, 0, 0), 0.1);
      groupRef.current.rotation.y += 0.01;
    }
  });

  return (
    <group ref={groupRef}>
      {/* 1. VISUAL GUARANTEE: Show Procedural Mesh while loading OR if model resolution fails */}
      {(!model || loading) && resolution && (
        <ProceduralMesh fallback={resolution.procedural} color={effect.params.color} />
      )}

      {/* 2. GLB RENDERER: Show high-fidelity model once loaded */}
      {model && !loading && (
        <primitive object={model} />
      )}

      {/* 3. SAFETY FALLBACK: If resolution is totally missing, show high-contrast beacon */}
      {!resolution && !model && (
        <ProceduralMesh 
          fallback={{ shape: 'box', modifiers: ['glow', 'rotation'], anchorOffset: [0,0,0], scale: [0.5,0.5,0.5] }} 
          color="#ff00ff" 
        />
      )}
    </group>
  );
}
