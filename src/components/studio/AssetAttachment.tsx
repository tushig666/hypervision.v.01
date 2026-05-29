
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
          addLog(`[Forensic] GLB_LOAD: SUCCESS | URL: ${asset.path}`, 'info');
          setScene(gltf.scene);
          onLoadState(false, false);
        }
      },
      undefined,
      (err) => {
        if (active) {
          addLog(`[Forensic] GLB_LOAD: FAILURE | URL: ${asset.path} | ERR: ${err}`, 'error');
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
  const auditCounter = useRef(0);
  
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const { addLog } = useStudioStore();
  const { camera, gl } = useThree();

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
      groupRef.current.position.set(0, 0, 0);
    }

    // 2. FORENSIC AUDIT (Every 120 frames)
    auditCounter.current++;
    if (auditCounter.current >= 120 && isVisible && groupRef.current) {
      auditCounter.current = 0;
      
      const worldPos = new THREE.Vector3();
      const worldScale = new THREE.Vector3();
      const worldRot = new THREE.Euler();
      groupRef.current.getWorldPosition(worldPos);
      groupRef.current.getWorldScale(worldScale);
      worldRot.setFromQuaternion(groupRef.current.quaternion);

      const bbox = new THREE.Box3().setFromObject(groupRef.current);
      const bsize = new THREE.Vector3();
      bbox.getSize(bsize);
      const bsphere = new THREE.Sphere();
      bbox.getBoundingSphere(bsphere);

      const camPos = state.camera.position;
      const dist = worldPos.distanceTo(camPos);
      
      const frustum = new THREE.Frustum();
      frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(state.camera.projectionMatrix, state.camera.matrixWorldInverse));
      const inFrustum = frustum.containsPoint(worldPos);

      let triCount = 0;
      groupRef.current.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          triCount += child.geometry.index ? child.geometry.index.count / 3 : child.geometry.attributes.position.count / 3;
        }
      });

      const auditData = [
        `[Forensic] WORLD_POS: [${worldPos.x.toFixed(3)}, ${worldPos.y.toFixed(3)}, ${worldPos.z.toFixed(3)}]`,
        `[Forensic] WORLD_SCALE: [${worldScale.x.toFixed(3)}, ${worldScale.y.toFixed(3)}, ${worldScale.z.toFixed(3)}]`,
        `[Forensic] WORLD_ROT: [${worldRot.x.toFixed(3)}, ${worldRot.y.toFixed(3)}, ${worldRot.z.toFixed(3)}]`,
        `[Forensic] BBOX_DIM: [${bsize.x.toFixed(3)}, ${bsize.y.toFixed(3)}, ${bsize.z.toFixed(3)}]`,
        `[Forensic] BSPHERE_RAD: ${bsphere.radius.toFixed(3)}`,
        `[Forensic] CAMERA_POS: [${camPos.x.toFixed(3)}, ${camPos.y.toFixed(3)}, ${camPos.z.toFixed(3)}]`,
        `[Forensic] DIST_CAM_OBJ: ${dist.toFixed(3)}`,
        `[Forensic] IN_FRUSTUM: ${inFrustum ? 'YES' : 'NO'}`,
        `[Forensic] TRI_COUNT: ${Math.round(triCount)}`
      ];

      auditData.forEach(d => addLog(d, 'info'));
    }
  });

  const debugFallback = (
    <Box args={[0.2, 0.2, 0.2]}>
      <meshBasicMaterial color="#FF0000" wireframe />
    </Box>
  );

  return (
    <group ref={groupRef}>
      {hasError ? debugFallback : (
        <ModelRenderer 
          asset={asset} 
          effect={effect} 
          onLoadState={handleLoadState} 
        />
      )}
      {isLoading && !hasError && debugFallback}
      {debugMode && <primitive object={new THREE.AxesHelper(0.5)} />}
    </group>
  );
}
