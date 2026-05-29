
"use client";

import React, { useRef, useState, useMemo, Suspense, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, Box } from '@react-three/drei';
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

// Resilient Error Boundary for 3D Models
class ModelErrorBoundary extends React.Component<{ children: React.ReactNode, fallback: React.ReactNode }, { hasError: boolean }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() { return { hasError: true }; }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function ModelRenderer({ asset, effect }: { asset: AssetMetadata, effect: VFXEffect }) {
  const { scene } = useGLTF(asset.path);

  const clonedScene = useMemo(() => {
    if (scene) {
      const clone = scene.clone();
      clone.scale.set(...asset.scale);
      clone.rotation.set(...asset.rotationOffset);
      clone.position.set(...asset.positionOffset);
      
      let meshCount = 0;
      clone.traverse((child: any) => {
        if (child instanceof THREE.Mesh) {
          meshCount++;
          if (child.material) {
            child.material = child.material.clone();
            child.material.emissive = new THREE.Color(effect.params.color);
            child.material.emissiveIntensity = effect.params.glow * 2;
            child.material.transparent = true;
          }
        }
      });
      
      console.debug(`[Audit] Asset ${asset.id} loaded. Sub-mesh count: ${meshCount}`);
      return clone;
    }
    return null;
  }, [scene, asset, effect.params.color, effect.params.glow]);

  if (!clonedScene) return null;
  return <primitive object={clonedScene} />;
}

export function AssetAttachment({ effect, anchorData, asset, debugMode }: AssetAttachmentProps) {
  const groupRef = useRef<THREE.Group>(null);
  const { state, addLog } = useStudioStore();
  
  const [smoothedPos] = useState(() => new THREE.Vector3());
  const [smoothedRot] = useState(() => new THREE.Quaternion());
  const [visibility, setVisibility] = useState(0);
  const lastLogTime = useRef<number>(0);

  useFrame((stateContext) => {
    if (!groupRef.current) return;

    const hasData = anchorData && anchorData.confidence > 0.4;
    let targetVisibility = hasData ? 1 : 0;
    
    // FRUSTUM CHECK
    const frustum = new THREE.Frustum();
    const matrix = new THREE.Matrix4().multiplyMatrices(stateContext.camera.projectionMatrix, stateContext.camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(matrix);
    const inFrustum = frustum.containsPoint(groupRef.current.position);

    // DEPTH MAPPING OCCLUSION
    if (hasData && anchorData && state.depthMap) {
      const screenPos = smoothedPos.clone().project(stateContext.camera);
      const x = Math.floor((screenPos.x * 0.5 + 0.5) * 256);
      const y = Math.floor((-screenPos.y * 0.5 + 0.5) * 256);
      const depthIdx = y * 256 + x;
      
      if (state.depthMap[depthIdx] === 15 && (anchorData.type === 'back' || anchorData.type === 'wall')) {
        targetVisibility *= 0.2; 
      }
    }

    setVisibility(v => THREE.MathUtils.lerp(v, targetVisibility, 0.1));
    groupRef.current.visible = visibility > 0.01;
    groupRef.current.scale.setScalar(visibility * (effect.params.scale || 1));

    if (hasData && anchorData) {
      const targetPos = new THREE.Vector3(anchorData.x, anchorData.y, anchorData.z);
      smoothedPos.lerp(targetPos, 0.2);
      groupRef.current.position.copy(smoothedPos);

      if (anchorData.rotation) {
        const targetRot = new THREE.Quaternion(anchorData.rotation.x, anchorData.rotation.y, anchorData.rotation.z, anchorData.rotation.w);
        smoothedRot.slerp(targetRot, 0.15);
        groupRef.current.quaternion.copy(smoothedRot);
      }
    }

    const now = Date.now();
    if (now - lastLogTime.current > 3000 && hasData) {
      const pos = groupRef.current.position;
      addLog(`[RenderAudit] ${effect.name} | Pos: ${pos.x.toFixed(2)}, ${pos.y.toFixed(2)}, ${pos.z.toFixed(2)} | InFrustum: ${inFrustum} | Visible: ${groupRef.current.visible}`, 'info');
      lastLogTime.current = now;
    }
  });

  const debugFallback = (
    <Box args={[0.2, 0.2, 0.2]}>
      <meshBasicMaterial color={effect.params.color} wireframe />
    </Box>
  );

  return (
    <group ref={groupRef}>
      <ModelErrorBoundary fallback={debugFallback}>
        <Suspense fallback={debugFallback}>
          <ModelRenderer asset={asset} effect={effect} />
        </Suspense>
      </ModelErrorBoundary>
      {debugMode && <primitive object={new THREE.AxesHelper(0.3)} />}
      <pointLight intensity={effect.params.intensity * 2} color={effect.params.color} distance={3} />
    </group>
  );
}
