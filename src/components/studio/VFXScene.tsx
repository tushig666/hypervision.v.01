
"use client";

import React from 'react';
import { VFXEffect, TrackingAnchor, SpatialSurface } from '@/engine/types';
import { AssetAttachment } from './AssetAttachment';
import { resolveAsset } from '@/engine/assets/registry';
import { useStudioStore } from '@/hooks/use-studio-store';
import { Grid } from '@react-three/drei';

interface VFXSceneProps {
  effects: VFXEffect[];
  anchors: Record<string, TrackingAnchor>;
  debugMode?: boolean;
}

function SurfaceHelper({ surface }: { surface: SpatialSurface }) {
  const color = surface.type === 'floor' ? '#477AFF' : surface.type === 'wall' ? '#00BFFF' : '#FFD700';
  return (
    <group position={[surface.center.x, surface.center.y, surface.center.z]}>
      <mesh rotation={surface.type === 'wall' ? [0, 0, 0] : [-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[surface.bounds.maxX - surface.bounds.minX, surface.bounds.maxY - surface.bounds.minY]} />
        <meshBasicMaterial color={color} transparent opacity={0.1} wireframe />
      </mesh>
      <Grid args={[10, 10]} sectionColor={color} cellColor={color} infiniteGrid fadeDistance={20} position={[0, 0.01, 0]} rotation={surface.type === 'wall' ? [0, 0, 0] : [-Math.PI / 2, 0, 0]} />
    </group>
  );
}

export function VFXScene({ effects, anchors, debugMode }: VFXSceneProps) {
  const { state } = useStudioStore();

  const resolveTargetAnchor = (effect: VFXEffect): TrackingAnchor | undefined => {
    const target = effect.anchor.toLowerCase();

    // 1. Check Body Anchors
    if (anchors[target]) return anchors[target];
    if (target === 'hand' || target === 'wrist') return anchors[`right_${target}`] || anchors[`left_${target}`];

    // 2. Check Surface Anchors (Environment)
    const surface = state.sceneGraph.surfaces.find(s => s.type === target);
    if (surface) {
      return {
        x: surface.center.x,
        y: surface.center.y,
        z: surface.center.z,
        confidence: surface.confidence,
        lastUpdate: Date.now(),
        type: surface.type
      };
    }

    // 3. Check Object Anchors (Vision)
    const detection = state.detections.find(d => d.label.toLowerCase() === target);
    if (detection) {
      return {
        x: (detection.center.x / 1280 - 0.5) * -7.5,
        y: (detection.center.y / 720 - 0.5) * -4.5,
        z: -2.5,
        confidence: detection.confidence,
        lastUpdate: Date.now(),
        type: 'object'
      };
    }

    return undefined;
  };

  return (
    <>
      {/* DIAGNOSTIC RENDER PROOF: Static 1m Red Cube at Origin */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#ff0000" emissive="#ff0000" emissiveIntensity={0.5} />
      </mesh>

      <ambientLight intensity={1.0} />
      <pointLight position={[10, 10, 10]} intensity={2.0} />
      
      {debugMode && state.sceneGraph.surfaces.map(surface => (
        <SurfaceHelper key={surface.id} surface={surface} />
      ))}

      {effects.filter(e => e.active).map((effect) => {
        const anchorData = resolveTargetAnchor(effect);
        const asset = resolveAsset(effect.name) || resolveAsset(effect.type);
        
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
