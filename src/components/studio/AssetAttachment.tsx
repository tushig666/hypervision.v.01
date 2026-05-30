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
        resolve(gltf.scene);
      }, undefined, reject);
    });

    this.pending.set(url, task);
    return task;
  }
}

const modelCache = GlobalModelCache.getInstance();

export function AssetAttachment({ effect, anchorData, debugMode }: AssetAttachmentProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [resolution, setResolution] = useState<ResolutionResult | null>(null);
  const [model, setModel] = useState<THREE.Group | null>(null);
  const [loading, setLoading] = useState(true);

  // RESOLUTION LIFECYCLE
  useEffect(() => {
    let isMounted = true;
    
    const resolve = async () => {
      setLoading(true);
      const res = await resolveAsset(effect.name);
      if (!isMounted) return;
      
      setResolution(res);

      if (res.url) {
        try {
          const loadedModel = await modelCache.fetch(res.url);
          if (isMounted) {
            setModel(loadedModel.clone());
            setLoading(false);
          }
        } catch (err) {
          if (isMounted) setLoading(false);
        }
      } else {
        setLoading(false);
      }
    };

    resolve();
    return () => { isMounted = false; };
  }, [effect.name]);

  // TRACKING LERP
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
      // Return to safety if no tracking
      groupRef.current.position.lerp(new THREE.Vector3(0, 0, 0), 0.05);
    }
  });

  // NO-EMPTY-SCENE RENDER LOGIC
  return (
    <group ref={groupRef}>
      {/* 1. Show Procedural Mesh as fallback during loading OR if no URL found */}
      {(loading || !model) && resolution && (
        <ProceduralMesh fallback={resolution.procedural} color={effect.params.color} />
      )}

      {/* 2. Show GLB Model once successfully loaded */}
      {!loading && model && (
        <primitive object={model} />
      )}

      {/* 3. Safety Check: If resolution is not even started, show generic beacon */}
      {!resolution && (
        <ProceduralMesh 
          fallback={{ shape: 'box', modifiers: ['glow', 'rotation'], anchorOffset: [0,0,0], scale: [0.1,0.1,0.1] }} 
          color="#ff00ff" 
        />
      )}
    </group>
  );
}
