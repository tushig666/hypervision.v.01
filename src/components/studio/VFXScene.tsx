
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
      <Grid 
        args={[10, 10]} 
        sectionColor={color} 
        cellColor={color} 
        infiniteGrid 
        fadeDistance={20}
        fadeStrength={1}
        position={[0, 0.01, 0]}
        rotation={surface.type === 'wall' ? [0, 0, 0] : [-Math.PI / 2, 0, 0]}
      />
    </group>
  );
}

export function VFXScene({ effects, anchors, debugMode }: VFXSceneProps) {
  const { state } = useStudioStore();

  return (
    <>
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} intensity={1} />
      <directionalLight position={[-5, 5, 5]} intensity={0.5} />
      
      {/* Visualise World Reconstruction Surfaces */}
      {debugMode && state.sceneGraph.surfaces.map(surface => (
        <SurfaceHelper key={surface.id} surface={surface} />
      ))}

      {effects.filter(e => e.active).map((effect) => {
        // Resolve Anchor
        let anchorData = anchors[effect.anchor];
        
        if (!anchorData) {
          // Handedness fallback
          if (effect.anchor === 'hand' || effect.anchor === 'wrist') {
            anchorData = anchors[`right_${effect.anchor}`] || anchors[`left_${effect.anchor}`];
          }
          
          // Surface fallback
          const surface = state.sceneGraph.surfaces.find(s => s.type === effect.anchor);
          if (surface) {
            anchorData = {
              x: surface.center.x,
              y: surface.center.y,
              z: surface.center.z,
              confidence: surface.confidence,
              lastUpdate: Date.now(),
              type: surface.type
            };
          }
        }
        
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
