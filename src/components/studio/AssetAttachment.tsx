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
    
    const loader = new GLTFLoader();
    loader.load(
      asset.path,
      (gltf) => {
        if (active) {
          setScene(gltf.scene);
          onLoadState(false, false);
          addLog(`[RenderProof] Asset ${asset.id} loaded successfully.`, 'info');
        }
      },
      undefined,
      (err) => {
        if (active) {
          onLoadState(false, true);
          addLog(`[RenderError] Asset ${asset.id} failed to load.`, 'warn');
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
  const { addLog } = useStudioStore();
  
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const smoothedPos = useRef(new THREE.Vector3());
  const smoothedRot = useRef(new THREE.Quaternion());
  const visibilityRef = useRef(0);
  const lastLogTime = useRef<number>(0);

  const handleLoadState = (loading: boolean, error: boolean) => {
    setIsLoading(loading);
    setHasError(error);
  };

  useFrame(() => {
    if (!groupRef.current) return;

    // FORCED VISIBILITY IN DEBUG MODE OR WHEN TRACKING IS ACTIVE
    const hasData = anchorData && anchorData.confidence > 0.4;
    const targetVisibility = (hasData || debugMode) ? 1 : 0;
    
    // Direct ref mutation for high-performance visibility updates
    if (debugMode) {
      visibilityRef.current = 1.0;
    } else {
      visibilityRef.current = THREE.MathUtils.lerp(visibilityRef.current, targetVisibility, 0.15);
    }
    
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
      // CENTER OBJECT IN VIEWPORT IF NO TRACKING DATA
      groupRef.current.position.set(0, 0, 0);
    }

    const now = Date.now();
    if (now - lastLogTime.current > 5000 && (hasData || debugMode)) {
      addLog(`[RenderAudit] ${effect.name} visible | Mode: ${debugMode ? 'DEBUG' : 'TRACKING'}`, 'info');
      lastLogTime.current = now;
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
