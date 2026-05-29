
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

export function VFXScene({ effects, anchors, debugMode }: VFXSceneProps) {
  return (
    <>
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} intensity={1} />
      <directionalLight position={[-5, 5, 5]} intensity={0.5} />
      
      {effects.filter(e => e.active).map((effect) => {
        // Resolve target anchor (Look for handedness prefix or fallback)
        const targetKey = effect.anchor.includes('_') ? effect.anchor : `right_${effect.anchor}`;
        const anchorData = anchors[targetKey] || anchors[`left_${effect.anchor}`] || anchors[effect.anchor];
        
        // Resolve 3D asset metadata
        const asset = resolveAsset(effect.name);
        
        // If we have a registry asset, use the AssetAttachment system
        if (asset) {
          return (
            <AssetAttachment 
              key={effect.id} 
              effect={effect} 
              anchorData={anchorData} 
              asset={asset}
              debugMode={debugMode}
            />
          );
        }

        // Default fallback for effects not in registry (Phase 2 style)
        return null;
      })}
    </>
  );
}
