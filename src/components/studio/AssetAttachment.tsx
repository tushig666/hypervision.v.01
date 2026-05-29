"use client";

import React, { useRef, useState, useMemo, Suspense } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, Box, Sphere } from '@react-three/drei';
import { VFXEffect, TrackingAnchor } from '@/engine/types';
import { AssetMetadata } from '@/engine/assets/registry';
import * as THREE from 'three';

interface AssetAttachmentProps {
  effect: VFXEffect;
  anchorData?: TrackingAnchor;
  asset: AssetMetadata;
  debugMode?: boolean;
}

/**
 * ModelRenderer
 * Loads and renders the GLTF model with registry offsets applied.
 */
function ModelRenderer({ asset, effect }: { asset: AssetMetadata, effect: VFXEffect }) {
  const { scene } = useGLTF(asset.path);
  const modelRef = useRef<THREE.Group>(null);

  // Apply registry-defined base transforms
  useMemo(() => {
    if (scene) {
      // Clone to avoid sharing materials/transforms between multiple instances of same asset
      const clonedScene = scene.clone();
      clonedScene.scale.set(...asset.scale);
      clonedScene.rotation.set(...asset.rotationOffset);
      clonedScene.position.set(...asset.positionOffset);
      
      clonedScene.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          if (child.material) {
            child.material = child.material.clone();
            child.material.emissive = new THREE.Color(effect.params.color);
            child.material.emissiveIntensity = effect.params.glow * 2;
          }
        }
      });
      return clonedScene;
    }
    return null;
  }, [scene, asset, effect.params.color, effect.params.glow]);

  return <primitive object={scene} ref={modelRef} />;
}

/**
 * FallbackRenderer
 * Stylized primitive used if model fails to load or during loading state.
 */
function FallbackRenderer({ asset, effect }: { asset: AssetMetadata, effect: VFXEffect }) {
  const color = new THREE.Color(effect.params.color);
  return (
    <group>
      <Box args={[0.1, 0.1, 0.1]}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2} transparent opacity={0.5} />
      </Box>
      <Sphere args={[0.05, 16, 16]}>
        <meshBasicMaterial color="white" transparent opacity={0.3} />
      </Sphere>
    </group>
  );
}

/**
 * AssetAttachment
 * Orchestrates coordinate smoothing and 3D rendering for a tracked asset.
 */
export function AssetAttachment({ effect, anchorData, asset, debugMode }: AssetAttachmentProps) {
  const groupRef = useRef<THREE.Group>(null);
  
  // Stabilization state
  const [smoothedPos] = useState(() => new THREE.Vector3());
  const [smoothedRot] = useState(() => new THREE.Quaternion());
  const [visibility, setVisibility] = useState(0);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    // Confidence threshold for visibility
    const hasData = anchorData && anchorData.confidence > 0.6;
    const targetVisibility = hasData ? 1 : 0;
    
    // Smooth fade in/out
    setVisibility(v => THREE.MathUtils.lerp(v, targetVisibility, 0.1));
    groupRef.current.visible = visibility > 0.01;
    groupRef.current.scale.setScalar(visibility);

    if (hasData && anchorData) {
      // 1. POSITION SMOOTHING (EMA)
      const targetPos = new THREE.Vector3(anchorData.x, anchorData.y, anchorData.z);
      smoothedPos.lerp(targetPos, 0.3); // Follow speed
      groupRef.current.position.copy(smoothedPos);

      // 2. ROTATION SMOOTHING (SLERP)
      if (anchorData.rotation) {
        const targetRot = new THREE.Quaternion(
          anchorData.rotation.x,
          anchorData.rotation.y,
          anchorData.rotation.z,
          anchorData.rotation.w
        );
        smoothedRot.slerp(targetRot, 0.2); // Orientation speed
        groupRef.current.quaternion.copy(smoothedRot);
      }
    }
  });

  return (
    <group ref={groupRef}>
      <Suspense fallback={<FallbackRenderer asset={asset} effect={effect} />}>
        <ModelRenderer asset={asset} effect={effect} />
      </Suspense>

      {debugMode && (
        <>
          <primitive object={new THREE.AxesHelper(0.5)} />
          <Sphere args={[0.05]}>
            <meshBasicMaterial color={effect.params.color} />
          </Sphere>
        </>
      )}
      
      <pointLight 
        intensity={effect.params.intensity * 2} 
        color={effect.params.color} 
        distance={2} 
      />
    </group>
  );
}
