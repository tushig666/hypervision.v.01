
"use client";

import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { AssetAttachment } from './AssetAttachment';
import { VFXEffect, TrackingAnchor } from '@/engine/types';
import { resolveAsset } from '@/engine/assets/registry';
import { useStudioStore, useStudioActions } from '@/hooks/use-studio-store';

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
 * Now reactively subscribes to specific state slices to ensure 
 * re-renders only occur when relevant data changes.
 */
export function VFXScene() {
  // Reactive selectors ensure this component only re-renders when these specific parts of state change
  const activeEffects = useStudioStore(state => state.activeEffects);
  const anchors = useStudioStore(state => state.anchors);
  const debugMode = useStudioStore(state => state.debugMode);

  return (
    <>
      <ambientLight intensity={1.5} />
      <pointLight position={[10, 10, 10]} intensity={2} />
      
      <RendererStats />
      
      {activeEffects.map((effect) => {
        const asset = resolveAsset(effect.name);
        if (!asset) return null;

        return (
          <AssetAttachment 
            key={effect.id}
            effect={effect}
            asset={asset}
            anchorData={anchors[effect.anchor]}
            debugMode={debugMode}
          />
        );
      })}
    </>
  );
}
