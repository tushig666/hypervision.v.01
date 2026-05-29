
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
      scene.scale.set(...asset.scale);
      scene.rotation.set(...asset.rotationOffset);
      scene.position.set(...asset.positionOffset);
      
      // Update materials based on effect intensity
      scene.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          if (child.material) {
            child.material.emissive = new THREE.Color(effect.params.color);
            child.material.emissiveIntensity = effect.params.glow * 2;
          }
        }
      });
    }
  }, [scene, asset, effect.params.color, effect.params.glow]);

  return <primitive object={scene} ref={modelRef} />;
}

/**
 * FallbackRenderer
 * Stylized primitive used if model fails to load or during loading state.
 */
function FallbackRenderer({ asset, effect }: { asset: AssetMetadata, effect: VFXEffect }) {
  return (
    <Box args={[0.1, 0.8, 0.1]}>
      <meshStandardMaterial 
        color={effect.params.color} 
        emissive={effect.params.color} 
        emissiveIntensity={2} 
        transparent 
        opacity={0.5} 
      />
    </Box>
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

    const hasData = anchorData && anchorData.confidence > 0.6;
    const targetVisibility = hasData ? 1 : 0;
    
    // Visibility smoothing
    setVisibility(v => THREE.MathUtils.lerp(v, targetVisibility, 0.1));
    groupRef.current.visible = visibility > 0.01;
    groupRef.current.scale.setScalar(visibility);

    if (hasData && anchorData) {
      // 1. POSITION LERP
      const targetPos = new THREE.Vector3(anchorData.x, anchorData.y, anchorData.z);
      smoothedPos.lerp(targetPos, 0.35); // Smooth pursuit
      groupRef.current.position.copy(smoothedPos);

      // 2. ROTATION SLERP (Spherical Linear Interpolation)
      if (anchorData.rotation) {
        const targetRot = new THREE.Quaternion(
          anchorData.rotation.x,
          anchorData.rotation.y,
          anchorData.rotation.z,
          anchorData.rotation.w
        );
        smoothedRot.slerp(targetRot, 0.2); // Smooth orientation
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
            <meshBasicMaterial color="white" />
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
