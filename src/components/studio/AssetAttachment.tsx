
"use client";

import React, { useRef, useState, useMemo, Suspense } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, Box, Sphere } from '@react-three/drei';
import { VFXEffect, TrackingAnchor } from '@/engine/types';
import { AssetMetadata } from '@/engine/assets/registry';
import { useStudioStore } from '@/hooks/use-studio-store';
import * as THREE from 'three';

interface AssetAttachmentProps {
  effect: VFXEffect;
  anchorData?: TrackingAnchor;
  asset: AssetMetadata;
  debugMode?: boolean;
}

function ModelRenderer({ asset, effect }: { asset: AssetMetadata, effect: VFXEffect }) {
  const { scene } = useGLTF(asset.path);
  const modelRef = useRef<THREE.Group>(null);

  useMemo(() => {
    if (scene) {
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
            
            // Phase 8: Spatial Occlusion Support
            // Enable transparent blending if depth suggests occlusion
            child.material.transparent = true;
          }
        }
      });
      return clonedScene;
    }
    return null;
  }, [scene, asset, effect.params.color, effect.params.glow]);

  return <primitive object={scene} ref={modelRef} />;
}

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

export function AssetAttachment({ effect, anchorData, asset, debugMode }: AssetAttachmentProps) {
  const groupRef = useRef<THREE.Group>(null);
  const { state } = useStudioStore();
  
  const [smoothedPos] = useState(() => new THREE.Vector3());
  const [smoothedRot] = useState(() => new THREE.Quaternion());
  const [visibility, setVisibility] = useState(0);

  useFrame((stateContext, delta) => {
    if (!groupRef.current) return;

    // 1. TRACKING CONFIDENCE
    const hasData = anchorData && anchorData.confidence > 0.6;
    let targetVisibility = hasData ? 1 : 0;
    
    // 2. PHASE 8: SPATIAL OCCLUSION ENGINE
    // If we have a depth map and anchor data, check if a person is in front of the asset
    if (hasData && anchorData && state.depthMap) {
      // Convert 3D world pos back to normalized screen coords to check depth map
      const screenPos = smoothedPos.clone().project(stateContext.camera);
      const x = Math.floor((screenPos.x * 0.5 + 0.5) * 256); // DeepLabV3 category mask is usually 256x256
      const y = Math.floor((-screenPos.y * 0.5 + 0.5) * 256);
      
      // If the pixel belongs to a "Person" (index 15 in COCO/DeepLab)
      // And the asset is "behind" the expected depth of the body
      const depthIdx = y * 256 + x;
      if (state.depthMap[depthIdx] === 15) { // Person class
        // Occlusion detected: User is in front of the asset
        // If anchor type is 'back' or 'body', we naturally expect some occlusion
        if (anchorData.type === 'back') {
          targetVisibility *= 0.1; // Dim/Hide if person is in front of "back" asset
        }
      }
    }

    setVisibility(v => THREE.MathUtils.lerp(v, targetVisibility, 0.1));
    groupRef.current.visible = visibility > 0.01;
    groupRef.current.scale.setScalar(visibility);

    if (hasData && anchorData) {
      const targetPos = new THREE.Vector3(anchorData.x, anchorData.y, anchorData.z);
      smoothedPos.lerp(targetPos, 0.3);
      groupRef.current.position.copy(smoothedPos);

      if (anchorData.rotation) {
        const targetRot = new THREE.Quaternion(
          anchorData.rotation.x,
          anchorData.rotation.y,
          anchorData.rotation.z,
          anchorData.rotation.w
        );
        smoothedRot.slerp(targetRot, 0.2);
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
