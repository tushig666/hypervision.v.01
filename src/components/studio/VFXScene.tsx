
"use client";

import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { AssetAttachment } from './AssetAttachment';
import { VFXEffect, TrackingAnchor } from '@/engine/types';
import { resolveAsset } from '@/engine/assets/registry';
import { useStudioStore, useStudioActions } from '@/hooks/use-studio-store';
import * as THREE from 'three';

/**
 * DEEP SCENE GRAPH AUDITOR
 * Performs a live traversal of the THREE.Scene to verify the presence of meshes.
 */
function SceneForensics() {
  const { scene, gl, camera } = useThree();
  const { addLog } = useStudioActions();
  const frameCount = useRef(0);

  useFrame(() => {
    frameCount.current++;
    if (frameCount.current >= 120) { // Every ~2 seconds
      frameCount.current = 0;
      
      let meshCount = 0;
      let groupCount = 0;
      
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) meshCount++;
        if (obj instanceof THREE.Group) groupCount++;
      });

      const auditMsg = `[SceneAudit] SceneChildren: ${scene.children.length} | Groups: ${groupCount} | Meshes: ${meshCount} | DrawCalls: ${gl.info.render.calls}`;
      const camMsg = `[CamAudit] Pos: [${camera.position.x.toFixed(2)}, ${camera.position.y.toFixed(2)}, ${camera.position.z.toFixed(2)}]`;
      
      addLog(auditMsg, 'info');
      addLog(camMsg, 'info');
      
      console.debug(auditMsg);
      console.debug('Full Scene Graph:', scene);
    }
  });

  return null;
}

/**
 * VFXScene Component.
 * Orchestrates the rendering of all active visual effects.
 */
export function VFXScene() {
  const activeEffects = useStudioStore(state => state.activeEffects) as VFXEffect[];
  const anchors = useStudioStore(state => state.anchors) as Record<string, TrackingAnchor>;
  const debugMode = useStudioStore(state => state.debugMode) as boolean;

  return (
    <>
      <ambientLight intensity={1.5} />
      <pointLight position={[10, 10, 10]} intensity={2} />
      
      <SceneForensics />

      {activeEffects && activeEffects.map((effect) => {
        const asset = resolveAsset(effect.name);
        
        // Final fallback metadata if registry resolution fails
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
