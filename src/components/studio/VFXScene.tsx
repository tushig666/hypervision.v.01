"use client";

import React from 'react';
import { VFXEffect, TrackingAnchor } from '@/engine/types';
import { AssetAttachment } from './AssetAttachment';
import { resolveAsset } from '@/engine/assets/registry';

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
      
      {/* RENDER ACTIVE TRACKED EFFECTS */}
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
