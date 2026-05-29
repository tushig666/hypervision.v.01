
"use client";

import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { AssetAttachment } from './AssetAttachment';
import { VFXEffect, TrackingAnchor } from '@/engine/types';
import { resolveAsset } from '@/engine/assets/registry';
import { useStudioStore } from '@/hooks/use-studio-store';

function RendererStats() {
  const { gl } = useThree();
  const { addLog } = useStudioStore();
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

interface VFXSceneProps {
  effects: VFXEffect[];
  anchors: Record<string, TrackingAnchor>;
  debugMode?: boolean;
}

export function VFXScene({ effects, anchors, debugMode }: VFXSceneProps) {
  return (
    <>
      <ambientLight intensity={1.5} />
      <pointLight position={[10, 10, 10]} intensity={2} />
      
      <RendererStats />
      
      {effects.map((effect) => {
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
