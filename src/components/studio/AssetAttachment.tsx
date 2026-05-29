
"use client";

import React, { useRef, useState, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Box } from '@react-three/drei';
import { VFXEffect, TrackingAnchor } from '@/engine/types';
import { AssetMetadata } from '@/engine/assets/registry';
import { useStudioStore } from '@/hooks/use-studio-store';
import * as THREE from 'three';
import { GLTFLoader } from 'three-stdlib';

/**
 * MODEL RENDERER
 * Atomic component that handles its own Loading -> Success/Error transition.
 * Ensures exactly one mesh exists in the scene graph for this effect.
 */
function ModelRenderer({ asset, effect }: { 
  asset: AssetMetadata, 
  effect: VFXEffect
}) {
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const [hasError, setHasError] = useState(false);
  const { addLog } = useStudioStore();

  useEffect(() => {
    if (!asset.path) {
      setHasError(true);
      return;
    }

    let active = true;
    const loader = new GLTFLoader();
    
    addLog(`[AssetAudit] START_LOAD: ${asset.id}`, 'info');
    
    loader.load(
      asset.path,
      (gltf) => {
        if (active) {
          addLog(`[AssetAudit] LOAD_SUCCESS: ${asset.id}`, 'info');
          setScene(gltf.scene);
        }
      },
      undefined,
      (err) => {
        if (active) {
          addLog(`[AssetAudit] LOAD_ERROR: ${asset.id} | Using error fallback.`, 'error');
          setHasError(true);
        }
      }
    );

    return () => { active = false; };
  }, [asset.path, asset.id, addLog]);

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

  // ATOMIC VISUAL SWAP
  if (hasError) {
    return (
      <Box args={[0.2, 0.2, 0.2]}>
        <meshBasicMaterial color={effect.params.color || "#FF0000"} wireframe />
      </Box>
    );
  }

  if (!processedScene) {
    // TEMPORARY LOADING INDICATOR (Replaced immediately on success)
    return (
      <Box args={[0.1, 0.1, 0.1]}>
        <meshBasicMaterial color="#477AFF" wireframe />
      </Box>
    );
  }

  return <primitive object={processedScene} />;
}

export function AssetAttachment({ effect, anchorData, asset, debugMode }: AssetAttachmentProps) {
  const groupRef = useRef<THREE.Group>(null);
  const smoothedPos = useRef(new THREE.Vector3());
  const smoothedRot = useRef(new THREE.Quaternion());
  
  useFrame(() => {
    if (!groupRef.current) return;

    // FORCE VISIBILITY: Prevent black screen during state transitions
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
      // DEFAULT POSITION: Center at origin if no tracking
      groupRef.current.position.set(0, 0, 0);
    }
  });

  return (
    <group ref={groupRef}>
      <ModelRenderer asset={asset} effect={effect} />
    </group>
  );
}
