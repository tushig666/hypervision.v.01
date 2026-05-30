"use client";

import React from 'react';
import { AssetAttachment } from './AssetAttachment';
import { VFXEffect, TrackingAnchor } from '@/engine/types';
import { useStudioStore } from '@/hooks/use-studio-store';

/**
 * VFXScene Component.
 * Orchestrates the rendering of all active visual effects.
 * Guaranteed to mount every effect in the activeEffects state.
 */
export function VFXScene() {
  const activeEffects = useStudioStore(state => state.activeEffects) as VFXEffect[];
  const anchors = useStudioStore(state => state.anchors) as Record<string, TrackingAnchor>;
  const debugMode = useStudioStore(state => state.debugMode) as boolean;

  // Scene-wide illumination ensures every object is visible
  return (
    <>
      <ambientLight intensity={1.5} />
      <pointLight position={[10, 10, 10]} intensity={2} />
      
      {/* 
        CRITICAL: We map over activeEffects directly. 
        AssetAttachment is designed to handle its own loading/fallback state 
        to ensure zero-latency visual feedback.
      */}
      {activeEffects.map((effect) => (
        <AssetAttachment 
          key={effect.id}
          effect={effect}
          anchorData={anchors ? anchors[effect.anchor] : undefined}
          debugMode={debugMode}
        />
      ))}
    </>
  );
}
