
"use client";

import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { AssetAttachment } from './AssetAttachment';
import { VFXEffect, TrackingAnchor } from '@/engine/types';
import { resolveAsset } from '@/engine/assets/registry';
import { useStudioStore, useStudioActions } from '@/hooks/use-studio-store';
import * as THREE from 'three';

/**
 * PRODUCTION DIAGNOSTIC COMPONENT
 * Emits raw renderer stats to the Telemetry Hub to verify draw calls and triangles.
 */
function RendererStats() {
  const { gl, scene } = useThree();
  const { addLog } = useStudioActions();
  const frameCount = useRef(0);

  useFrame(() => {
    frameCount.current++;
    if (frameCount.current >= 120) { // Every ~2 seconds
      frameCount.current = 0;
      const info = gl.info;
      
      const meshes: THREE.Mesh[] = [];
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.visible) meshes.push(obj);
      });

      addLog(`[RenderAudit] DRAW_CALLS: ${info.render.calls} | TRIANGLES: ${info.render.triangles} | ACTIVE_MESHES: ${meshes.length}`, 'info');
    }
  });

  return null;
}

/**
 * VFXScene Component.
 * Guaranteed to never return null if activeEffects exist.
 */
export function VFXScene() {
  // REACTIVE SUBSCRIPTION: Subscribing directly to state slices ensures immediate updates
  const activeEffects = useStudioStore(state => state.activeEffects) as VFXEffect[];
  const anchors = useStudioStore(state => state.anchors) as Record<string, TrackingAnchor>;
  const debugMode = useStudioStore(state => state.debugMode) as boolean;

  return (
    <>
      <ambientLight intensity={1.5} />
      <pointLight position={[10, 10, 10]} intensity={2} />
      
      <RendererStats />

      {activeEffects && activeEffects.map((effect) => {
        const asset = resolveAsset(effect.name);
        
        // Fallback metadata if registry resolution fails
        const fallbackAsset = {
          id: effect.name,
          type: effect.type || 'other',
          path: '', 
          scale: [1, 1, 1] as [number, number, number],
          positionOffset: [0, 0, 0] as [number, number, number],
          rotationOffset: [0, 0, 0] as [number, number, number],
          anchor: effect.anchor
        };

        return (
          <AssetAttachment 
            key={effect.id}
            effect={effect}
            asset={asset || fallbackAsset}
            anchorData={anchors ? anchors[effect.anchor] : undefined}
            debugMode={debugMode}
          />
        );
      })}
    </>
  );
}
