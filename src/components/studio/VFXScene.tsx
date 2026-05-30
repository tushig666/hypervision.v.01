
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
  const { gl, camera, scene } = useThree();
  const { addLog } = useStudioActions();
  const frameCount = useRef(0);

  useFrame(() => {
    frameCount.current++;
    if (frameCount.current >= 60) {
      frameCount.current = 0;
      const info = gl.info;
      
      const meshes: THREE.Mesh[] = [];
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) meshes.push(obj);
      });

      console.log('--- HYPERVISION RENDER AUDIT ---');
      console.log('Scene Children:', scene.children.length);
      console.log('Visible Meshes:', meshes.filter(m => m.visible).length);
      console.log('Triangles:', info.render.triangles);
      console.log('Draw Calls:', info.render.calls);
      console.log('--------------------------------');
      
      addLog(`[RenderAudit] CALLS: ${info.render.calls} | TRIS: ${info.render.triangles} | MESHES: ${meshes.length}`, 'info');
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

      {/* DIAGNOSTIC CUBE: Removed once visibility is confirmed */}
      <mesh position={[0, 0, 0]} name="audit-cube" visible={debugMode}>
        <boxGeometry args={[0.5, 0.5, 0.5]} />
        <meshBasicMaterial color="hotpink" wireframe />
      </mesh>
      
      {activeEffects && activeEffects.map((effect) => {
        const asset = resolveAsset(effect.name);
        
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
