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
        // Advanced Anchor Resolution
        // 1. Exact match (e.g. 'head', 'back')
        // 2. Handedness prefix (e.g. 'right_hand')
        let anchorData = anchors[effect.anchor];
        
        if (!anchorData) {
          // If the effect asks for 'hand' or 'wrist', try 'right_' then 'left_'
          if (effect.anchor === 'hand' || effect.anchor === 'wrist') {
            anchorData = anchors[`right_${effect.anchor}`] || anchors[`left_${effect.anchor}`];
          }
        }
        
        // Resolve 3D asset metadata
        const asset = resolveAsset(effect.name);
        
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

        return null;
      })}
    </>
  );
}
