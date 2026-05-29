"use client";

import React, { useRef, useState, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Box } from '@react-three/drei';
import { VFXEffect, TrackingAnchor } from '@/engine/types';
import { AssetMetadata } from '@/engine/assets/registry';
import { useStudioStore } from '@/hooks/use-studio-store';
import * as THREE from 'three';
import { GLTFLoader } from 'three-stdlib';

interface AssetAttachmentProps {
  effect: VFXEffect;
  anchorData?: TrackingAnchor;
  asset: AssetMetadata;
  debugMode?: boolean;
}

function ModelRenderer({ asset, effect, onLoadState }: { 
  asset: AssetMetadata, 
  effect: VFXEffect,
  onLoadState: (loading: boolean, error: boolean) => void 
}) {
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const { addLog } = useStudioStore();

  useEffect(() => {
    let active = true;
    onLoadState(true, false);
    
    // VERBOSE TELEMETRY LOADER
    const manager = new THREE.LoadingManager();
    manager.onStart = (url) => console.log(`[GLB] Loading: ${url}`);
    manager.onError = (url) => console.error(`[GLB] Error loading: ${url}`);
    
    const loader = new GLTFLoader(manager);
    // Explicitly set crossorigin to anonymous to handle CDN CORS policies
    loader.setCrossOrigin('anonymous');

    loader.load(
      asset.path,
      (gltf) => {
        if (active) {
          // TELEMETRY AUDIT
          const box = new THREE.Box3().setFromObject(gltf.scene);
          const size = new THREE.Vector3();
          box.getSize(size);
          const meshes: THREE.Mesh[] = [];
          gltf.scene.traverse((child) => {
            if (child instanceof THREE.Mesh) meshes.push(child);
          });

          addLog(`[Render] ${asset.id} loaded successfully. URL: ${asset.path}`, 'info');
          addLog(`[Audit] Meshes: ${meshes.length} | Bounds: ${size.x.toFixed(2)}x${size.y.toFixed(2)}x${size.z.toFixed(2)}`, 'info');
          
          setScene(gltf.scene);
          onLoadState(false, false);
        }
      },
      undefined,
      (err) => {
        if (active) {
          console.error(`[GLB] Critical Failure: ${asset.id}`, err);
          onLoadState(false, true);
          addLog(`[Error] Asset ${asset.id} failed to fetch. Rendering wireframe fallback.`, 'error');
          addLog(`[Error Trace] ${asset.path}`, 'error');
        }
      }
    );

    return () => { active = false; };
  }, [asset.path, asset.id, addLog, onLoadState]);

  const processedScene = useMemo(() => {
    if (!scene) return null;
    const clone = scene.clone();
    clone.scale.set(...asset.scale);
    clone.rotation.set(...asset.rotationOffset);
    clone.position.set(...asset.positionOffset);
    
    clone.traverse((child: any) => {
      if (child instanceof THREE.Mesh) {
        if (child.material) {
          child.material = child.material.clone();
          child.material.emissive = new THREE.Color(effect.params.color);
          child.material.emissiveIntensity = effect.params.glow * 2;
          child.material.transparent = true;
          child.material.visible = true;
          child.material.opacity = 1.0;
        }
      }
    });
    return clone;
  }, [scene, asset, effect.params.color, effect.params.glow]);

  if (!processedScene) return null;
  return <primitive object={processedScene} />;
}

export function AssetAttachment({ effect, anchorData, asset, debugMode }: AssetAttachmentProps) {
  const groupRef = useRef<THREE.Group>(null);
  const smoothedPos = useRef(new THREE.Vector3());
  const smoothedRot = useRef(new THREE.Quaternion());
  const visibilityRef = useRef(0);
  
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const handleLoadState = (loading: boolean, error: boolean) => {
    setIsLoading(loading);
    setHasError(error);
  };

  useFrame(() => {
    if (!groupRef.current) return;

    // Use a higher confidence threshold for stability
    const hasData = anchorData && anchorData.confidence > 0.4;
    const targetVisibility = (hasData || debugMode) ? 1 : 0;
    
    // Smooth visibility transitions
    visibilityRef.current = THREE.MathUtils.lerp(visibilityRef.current, targetVisibility, 0.15);
    groupRef.current.visible = visibilityRef.current > 0.01;
    groupRef.current.scale.setScalar(visibilityRef.current * (effect.params.scale || 1));

    if (hasData && anchorData) {
      const targetPos = new THREE.Vector3(anchorData.x, anchorData.y, anchorData.z);
      smoothedPos.current.lerp(targetPos, 0.25);
      groupRef.current.position.copy(smoothedPos.current);

      if (anchorData.rotation) {
        const targetRot = new THREE.Quaternion(anchorData.rotation.x, anchorData.rotation.y, anchorData.rotation.z, anchorData.rotation.w);
        smoothedRot.current.slerp(targetRot, 0.2);
        groupRef.current.quaternion.copy(smoothedRot.current);
      }
    } else if (debugMode) {
      // In debug mode without tracking, center at origin
      groupRef.current.position.set(0, 0, 0);
    }
  });

  const debugFallback = (
    <Box args={[0.2, 0.2, 0.2]}>
      <meshBasicMaterial color={effect.params.color} wireframe />
    </Box>
  );

  return (
    <group ref={groupRef} visible={false}>
      {hasError ? debugFallback : (
        <ModelRenderer 
          asset={asset} 
          effect={effect} 
          onLoadState={handleLoadState} 
        />
      )}
      {isLoading && !hasError && debugFallback}
      {debugMode && <primitive object={new THREE.AxesHelper(0.3)} />}
      <pointLight intensity={effect.params.intensity * 2} color={effect.params.color} distance={3} />
    </group>
  );
}
