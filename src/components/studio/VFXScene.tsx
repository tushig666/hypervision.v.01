
"use client";

import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { AssetAttachment } from './AssetAttachment';
import { VFXEffect, TrackingAnchor } from '@/engine/types';
import { resolveAsset } from '@/engine/assets/registry';
import { useStudioStore, useStudioActions } from '@/hooks/use-studio-store';
import { Box } from '@react-three/drei';

/**
 * PRODUCTION DIAGNOSTIC COMPONENT
 * Emits raw renderer stats to the Telemetry Hub to verify draw calls and triangles.
 */
function RendererStats() {
  const { gl } = useThree();
  const { addLog } = useStudioActions();
  const frameCount = useRef(0);

  useFrame(() => {
    frameCount.current++;
    if (frameCount.current >= 120) {
      frameCount.current = 0;
      const info = gl.info;
      addLog(`[RenderAudit] CALLS: ${info.render.calls} | TRIS: ${info.render.triangles} | GEOM: ${info.memory.geometries}`, 'info');
    }
  });

  return null;
}

/**
 * VFXScene Component.
 * Guaranteed to never return null if activeEffects exist.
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

      {/* GLOBAL DIAGNOSTIC ANCHOR: Visual proof that the WebGL context is active */}
      <Box position={[0, 0, 0]} args={[0.05, 0.05, 0.05]}>
        <meshBasicMaterial color="#00FF00" wireframe />
      </Box>
      
      {activeEffects.map((effect) => {
        const asset = resolveAsset(effect.name);
        
        // NO SILENT FAILURES: Construct a robust fallback if registry fails
        const fallbackAsset = {
          id: effect.name,
          type: effect.type || 'other',
          path: '', // Triggers wireframe fallback in AssetAttachment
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
            debugMode={debugMode || true} // Force debug visibility for verification
          />
        );
      })}
    </>
  );
}
