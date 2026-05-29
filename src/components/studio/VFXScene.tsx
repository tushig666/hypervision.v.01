"use client";

import React, { useEffect, useState } from 'react';
import { Box } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFLoader } from 'three-stdlib';
import { VFXEffect, TrackingAnchor } from '@/engine/types';
import { AssetAttachment } from './AssetAttachment';
import { resolveAsset } from '@/engine/assets/registry';

/**
 * VisualAuditCore: Diagnostic Component
 * Forces a crown model into the origin to verify the GLTF pipeline.
 */
function VisualAuditCore() {
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const [error, setError] = useState(false);
  const path = 'https://cdn.jsdelivr.net/gh/pmndrs/market-assets@master/models/crown/model.glb';

  useEffect(() => {
    console.log('[Audit] Initiating Crown Load Test:', path);
    const loader = new GLTFLoader();
    loader.setCrossOrigin('anonymous');
    
    loader.load(
      path,
      (gltf) => {
        console.log('[Audit] GLTF Success: Crown Model Loaded');
        setScene(gltf.scene);
      },
      undefined,
      (err) => {
        console.error('[Audit] GLTF Error:', err);
        setError(true);
      }
    );
  }, [path]);

  if (error) {
    return (
      <Box args={[0.5, 0.5, 0.5]} position={[0, 0, 0]}>
        <meshBasicMaterial color="#ff0000" wireframe />
      </Box>
    );
  }

  if (!scene) return null;

  return <primitive object={scene} position={[0, 0, 0]} scale={[1, 1, 1]} />;
}

interface VFXSceneProps {
  effects: VFXEffect[];
  anchors: Record<string, TrackingAnchor>;
  debugMode?: boolean;
}

export function VFXScene({ effects = [], anchors = {}, debugMode = false }: VFXSceneProps) {
  return (
    <>
      <ambientLight intensity={1.5} />
      <pointLight position={[10, 10, 10]} intensity={2.0} />
      
      {/* 1. MANDATORY VISUAL AUDIT TARGET */}
      <VisualAuditCore />

      {/* 2. DYNAMIC TRACKED EFFECTS */}
      {effects.map((effect) => {
        const asset = resolveAsset(effect.name);
        const anchorData = anchors[effect.anchor];
        
        if (!asset) return null;

        return (
          <AssetAttachment 
            key={effect.id}
            effect={effect}
            anchorData={anchorData}
            asset={asset}
            debugMode={debugMode}
          />
        );
      })}
    </>
  );
}
