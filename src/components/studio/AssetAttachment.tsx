
"use client";

import React, { useRef, useState, useMemo, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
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
          addLog(`[Audit] ASSET_LOAD_SUCCESS: ${asset.id}`, 'info');
          setScene(gltf.scene);
          onLoadState(false, false);
        }
      },
      undefined,
      (err) => {
        if (active) {
          addLog(`[Audit] ASSET_LOAD_ERROR: ${asset.id} | ${err}`, 'error');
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
          child.material.visible = true;
          child.material.depthTest = true;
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
  const auditCounter = useRef(0);
  
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const { addLog } = useStudioStore();
  const { camera } = useThree();

  const handleLoadState = (loading: boolean, error: boolean) => {
    setIsLoading(loading);
    setHasError(error);
  };

  useFrame((state) => {
    if (!groupRef.current) return;

    // 1. DYNAMIC TRACKING LOGIC
    const hasData = anchorData && anchorData.confidence > 0.4;
    const isVisible = hasData || debugMode;
    groupRef.current.visible = !!isVisible;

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
      // Force position to center if no tracking but debug is on
      groupRef.current.position.set(0, 0, 0);
    }

    // 2. FORENSIC AUDIT (Every 120 frames)
    auditCounter.current++;
    if (auditCounter.current >= 120 && isVisible) {
      auditCounter.current = 0;
      
      const worldPos = new THREE.Vector3();
      groupRef.current.getWorldPosition(worldPos);
      
      const frustum = new THREE.Frustum();
      frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(state.camera.projectionMatrix, state.camera.matrixWorldInverse));
      const inFrustum = frustum.containsPoint(worldPos);

      let triCount = 0;
      let meshCount = 0;
      groupRef.current.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          meshCount++;
          triCount += child.geometry.index ? child.geometry.index.count / 3 : child.geometry.attributes.position.count / 3;
        }
      });

      addLog(`[Audit] ${effect.name.toUpperCase()} | POS: ${worldPos.x.toFixed(2)},${worldPos.y.toFixed(2)},${worldPos.z.toFixed(2)} | FRUSTUM: ${inFrustum ? 'YES' : 'NO'} | MESHES: ${meshCount} | TRIS: ${Math.round(triCount)}`, 'ai');
    }
  });

  return (
    <group ref={groupRef}>
      {hasError ? (
        <Box args={[0.2, 0.2, 0.2]}>
          <meshBasicMaterial color="#FF0000" wireframe />
        </Box>
      ) : (
        <ModelRenderer 
          asset={asset} 
          effect={effect} 
          onLoadState={handleLoadState} 
        />
      )}
      {/* Permanent debug box if tracking is lost but debug is on */}
      {debugMode && !hasError && (
        <Box args={[0.05, 0.05, 0.05]}>
          <meshBasicMaterial color="#00FF00" wireframe />
        </Box>
      )}
    </group>
  );
}
