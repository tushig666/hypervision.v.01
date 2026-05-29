
"use client";

import React from 'react';
import { AssetAttachment } from './AssetAttachment';
import { VFXEffect, TrackingAnchor } from '@/engine/types';
import { resolveAsset } from '@/engine/assets/registry';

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
