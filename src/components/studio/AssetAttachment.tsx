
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
  debugMode: boolean;
}

/**
 * ATOMIC ASSET RENDERER
 * Handles its own Loading -> Success/Error transition.
 * Returns exactly one mesh representation to prevent duplicates.
 */
function ModelRenderer({ asset, effect }: { 
  asset: AssetMetadata, 
  effect: VFXEffect
}) {
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const addLog = useStudioStore(state => state.addLog);

  useEffect(() => {
    if (!asset.path) {
      setStatus('error');
      return;
    }

    const loader = new GLTFLoader();
    loader.load(
      asset.path,
      (gltf) => {
        setScene(gltf.scene);
        setStatus('success');
        if (addLog) addLog(`[Asset] Loaded: ${asset.id}`, 'info');
      },
      undefined,
      () => {
        setStatus('error');
        if (addLog) addLog(`[Asset] Load Failed: ${asset.id}`, 'error');
      }
    );
  }, [asset.path, asset.id, addLog]);

  const processedScene = useMemo(() => {
    if (!scene) return null;
    const clone = scene.clone();
    clone.scale.set(...asset.scale);
    clone.rotation.set(...asset.rotationOffset);
    clone.position.set(...asset.positionOffset);
    
    clone.traverse((child: any) => {
      if (child instanceof THREE.Mesh) {
        child.material = child.material.clone();
        child.material.emissive = new THREE.Color(effect.params.color);
        child.material.emissiveIntensity = (effect.params.glow || 0.8) * 2;
      }
    });
    return clone;
  }, [scene, asset, effect.params.color, effect.params.glow]);

  if (status === 'error') {
    return (
      <Box args={[0.3, 0.3, 0.3]}>
        <meshBasicMaterial color="#FF4D4D" wireframe />
      </Box>
    );
  }

  if (status === 'loading' || !processedScene) {
    return (
      <Box args={[0.2, 0.2, 0.2]}>
        <meshBasicMaterial color="#477AFF" wireframe />
      </Box>
    );
  }

  return <primitive object={processedScene} />;
}

export function AssetAttachment({ effect, anchorData, asset, debugMode }: AssetAttachmentProps) {
  const groupRef = useRef<THREE.Group>(null);
  const smoothedPos = useRef(new THREE.Vector3());
  
  useFrame(() => {
    if (!groupRef.current) return;

    // FORCE VISIBILITY FOR DEBUGGING
    groupRef.current.visible = true;

    // Determine if we have valid spatial data
    const hasTracking = anchorData && anchorData.confidence > 0.3;

    if (hasTracking && anchorData) {
      const targetPos = new THREE.Vector3(anchorData.x, anchorData.y, anchorData.z);
      // Faster lerp for more immediate visual feedback
      smoothedPos.current.lerp(targetPos, 0.3);
      groupRef.current.position.copy(smoothedPos.current);

      if (anchorData.rotation) {
        const targetRot = new THREE.Quaternion(anchorData.rotation.x, anchorData.rotation.y, anchorData.rotation.z, anchorData.rotation.w);
        groupRef.current.quaternion.slerp(targetRot, 0.2);
      }
    } else {
      // IF NO TRACKING: Snap to world origin so the user can actually see the mesh
      groupRef.current.position.set(0, 0, 0);
    }
  });

  return (
    <group ref={groupRef}>
      {debugMode && (
        <Box args={[0.4, 0.4, 0.4]}>
          <meshBasicMaterial color="#00FF00" wireframe transparent opacity={0.3} />
        </Box>
      )}
      <ModelRenderer asset={asset} effect={effect} />
    </group>
  );
}
