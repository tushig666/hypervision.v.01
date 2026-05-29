
"use client";

import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { AssetAttachment } from './AssetAttachment';
import { VFXEffect, TrackingAnchor } from '@/engine/types';
import { resolveAsset } from '@/engine/assets/registry';
import { useStudioStore, useStudioActions } from '@/hooks/use-studio-store';
import { Box } from '@react-three/drei';

function RendererStats() {
  const { gl } = useThree();
  const { addLog } = useStudioActions();
  const frameCount = useRef(0);

  useFrame(() => {
    frameCount.current++;
    if (frameCount.current >= 180) {
      frameCount.current = 0;
      const info = gl.info;
      addLog(`[GlobalStats] CALLS: ${info.render.calls} | TRIS: ${info.render.triangles} | GEOM: ${info.memory.geometries} | TEXTURES: ${info.memory.textures}`, 'info');
    }
  });

  return null;
}

/**
 * VFXScene Component.
 */
export function VFXScene() {
  const activeEffects = useStudioStore(state => state.activeEffects);
  const anchors = useStudioStore(state => state.anchors);
  const debugMode = useStudioStore(state => state.debugMode);

  return (
    <>
      <ambientLight intensity={1.5} />
      <pointLight position={[10, 10, 10]} intensity={2} />
      
      <RendererStats />

      {/* GLOBAL DIAGNOSTIC CUBE: Guaranteed to render if WebGL is working */}
      {debugMode && (
        <Box position={[0, 0, 0]} args={[0.1, 0.1, 0.1]}>
          <meshBasicMaterial color="#FF0000" wireframe />
        </Box>
      )}
      
      {activeEffects.map((effect) => {
        const asset = resolveAsset(effect.name);
        // Fallback metadata for assets not in registry
        const fallbackAsset = {
          id: effect.name,
          type: effect.type,
          path: '',
          scale: [1, 1, 1],
          positionOffset: [0, 0, 0],
          rotationOffset: [0, 0, 0],
          anchor: effect.anchor
        };

        return (
          <AssetAttachment 
            key={effect.id}
            effect={effect}
            asset={(asset as any) || fallbackAsset}
            anchorData={anchors[effect.anchor]}
            debugMode={debugMode}
          />
        );
      })}
    </>
  );
}
