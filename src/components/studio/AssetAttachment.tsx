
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

/**
 * MODEL RENDERER
 * Loads GLB assets but provides an internal fallback to prevent black screens.
 */
function ModelRenderer({ asset, effect, onLoadState }: { 
  asset: AssetMetadata, 
  effect: VFXEffect,
  onLoadState: (loading: boolean, error: boolean) => void 
}) {
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const { addLog } = useStudioStore();

  useEffect(() => {
    if (!asset.path) {
      onLoadState(false, true);
      return;
    }

    let active = true;
    onLoadState(true, false);
    
    const loader = new GLTFLoader();
    loader.load(
      asset.path,
      (gltf) => {
        if (active) {
          addLog(`[AssetAudit] LOAD_SUCCESS: ${asset.id}`, 'info');
          setScene(gltf.scene);
          onLoadState(false, false);
        }
      },
      undefined,
      (err) => {
        if (active) {
          addLog(`[AssetAudit] LOAD_ERROR: ${asset.id} | Using fallback wireframe.`, 'error');
          onLoadState(false, true);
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
          child.material.emissiveIntensity = (effect.params.glow || 0.8) * 2;
          child.material.transparent = true;
          child.material.opacity = 1.0;
        }
      }
    });
    return clone;
  }, [scene, asset, effect.params.color, effect.params.glow]);

  // NO SILENT NULL: If scene is not ready, return a tiny indicator
  if (!processedScene) return (
    <Box args={[0.05, 0.05, 0.05]}>
      <meshBasicMaterial color="#FFFFFF" wireframe />
    </Box>
  );

  return <primitive object={processedScene} />;
}

export function AssetAttachment({ effect, anchorData, asset, debugMode }: AssetAttachmentProps) {
  const groupRef = useRef<THREE.Group>(null);
  const smoothedPos = useRef(new THREE.Vector3());
  const smoothedRot = useRef(new THREE.Quaternion());
  
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const { addLog } = useStudioStore();

  const handleLoadState = (loading: boolean, error: boolean) => {
    setIsLoading(loading);
    setHasError(error);
  };

  useFrame(() => {
    if (!groupRef.current) return;

    // STABILITY FIX: Force visibility true to eliminate black screen
    groupRef.current.visible = true;

    const hasTracking = anchorData && anchorData.confidence > 0.3;

    if (hasTracking && anchorData) {
      const targetPos = new THREE.Vector3(anchorData.x, anchorData.y, anchorData.z);
      smoothedPos.current.lerp(targetPos, 0.25);
      groupRef.current.position.copy(smoothedPos.current);

      if (anchorData.rotation) {
        const targetRot = new THREE.Quaternion(anchorData.rotation.x, anchorData.rotation.y, anchorData.rotation.z, anchorData.rotation.w);
        smoothedRot.current.slerp(targetRot, 0.2);
        groupRef.current.quaternion.copy(smoothedRot.current);
      }
    } else {
      // DEFAULT POSITION: Keep visible at origin if no tracking
      groupRef.current.position.set(0, 0, 0);
    }
  });

  return (
    <group ref={groupRef}>
      {/* 
          VISUAL FAIL-SAFE: 
          If there's an error, a path missing, or we're loading, show a wireframe box.
          This ensures the user ALWAYS sees where the effect is supposed to be.
      */}
      {hasError || !asset.path ? (
        <Box args={[0.2, 0.2, 0.2]}>
          <meshBasicMaterial color={effect.params.color || "#FF0000"} wireframe />
        </Box>
      ) : (
        <ModelRenderer 
          asset={asset} 
          effect={effect} 
          onLoadState={handleLoadState} 
        />
      )}
      
      {isLoading && !hasError && (
        <Box args={[0.1, 0.1, 0.1]}>
          <meshBasicMaterial color="#477AFF" wireframe />
        </Box>
      )}
    </group>
  );
}
