
"use client";

import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sphere, Box, Torus, Sparkles, MeshDistortMaterial, MeshWobbleMaterial, Float } from '@react-three/drei';
import { VFXEffect, TrackingAnchor } from '@/engine/types';
import * as THREE from 'three';

interface VFXSceneProps {
  effects: VFXEffect[];
  anchors: Record<string, TrackingAnchor>;
  debugMode?: boolean;
}

function EffectItem({ effect, anchorData, debugMode }: { effect: VFXEffect, anchorData?: TrackingAnchor, debugMode?: boolean }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);

  // Fallback if tracking is lost
  const targetPos = useMemo(() => {
    if (anchorData) return new THREE.Vector3(anchorData.x, anchorData.y, anchorData.z);
    return null;
  }, [anchorData]);

  useFrame((state) => {
    if (!groupRef.current) return;
    
    if (targetPos) {
      groupRef.current.position.lerp(targetPos, 0.3);
      groupRef.current.visible = true;
    } else {
      groupRef.current.visible = false;
    }

    if (meshRef.current) {
      const t = state.clock.getElapsedTime();
      const intensity = effect.params.intensity || 1;

      if (effect.animation.includes('pulsing')) {
        const s = 1 + Math.sin(t * 4) * 0.2 * intensity;
        meshRef.current.scale.set(s, s, s);
      }
      if (effect.animation.includes('dynamic') || effect.animation.includes('swirling')) {
        meshRef.current.rotation.y += 0.05 * intensity;
        meshRef.current.rotation.z += 0.02 * intensity;
      }
    }
  });

  const color = effect.params.color || '#477aff';
  const emissiveIntensity = (effect.params.glow || 1) * 10;

  return (
    <group ref={groupRef}>
      {/* CORE VFX MAPPING */}
      <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
        <group ref={meshRef}>
          {effect.type === 'shield' && (
            <Torus args={[0.8, 0.05, 16, 100]}>
              <MeshDistortMaterial 
                color={color} 
                speed={4} 
                distort={0.4} 
                transparent 
                opacity={0.7} 
                emissive={color}
                emissiveIntensity={emissiveIntensity}
              />
            </Torus>
          )}

          {effect.type === 'weapon' && (
            <group>
              <Box args={[0.1, 2.0, 0.1]}>
                <MeshWobbleMaterial 
                  color={color} 
                  factor={0.6} 
                  speed={10} 
                  emissive={color} 
                  emissiveIntensity={emissiveIntensity * 1.5} 
                />
              </Box>
              <Sparkles count={40} scale={2} size={3} color={color} speed={2} />
            </group>
          )}

          {(effect.type === 'aura' || effect.type === 'particles' || effect.type === 'other') && (
            <group>
              <Sphere args={[0.6, 32, 32]}>
                <MeshDistortMaterial 
                  color={color} 
                  speed={6} 
                  distort={0.6} 
                  transparent 
                  opacity={0.4} 
                  emissive={color}
                  emissiveIntensity={emissiveIntensity}
                />
              </Sphere>
              <Sparkles count={60} scale={1.5} size={4} speed={3} color={color} />
            </group>
          )}

          {effect.type === 'wings' && (
            <group scale={1.2}>
              <Box args={[1.5, 0.6, 0.05]} position={[-0.9, 0, -0.1]} rotation={[0, 0.4, 0.2]}>
                <MeshDistortMaterial color={color} speed={3} distort={0.5} transparent opacity={0.5} emissive={color} emissiveIntensity={emissiveIntensity} />
              </Box>
              <Box args={[1.5, 0.6, 0.05]} position={[0.9, 0, -0.1]} rotation={[0, -0.4, -0.2]}>
                <MeshDistortMaterial color={color} speed={3} distort={0.5} transparent opacity={0.5} emissive={color} emissiveIntensity={emissiveIntensity} />
              </Box>
            </group>
          )}
        </group>
      </Float>

      <pointLight intensity={2 * effect.params.intensity} distance={10} color={color} />
    </group>
  );
}

export function VFXScene({ effects, anchors, debugMode }: VFXSceneProps) {
  return (
    <>
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} intensity={1} />
      
      {effects.filter(e => e.active).map((effect) => {
        // Resolve anchor: Check for specific 'right_wrist' or 'left_wrist' or fallback to 'hand'
        const targetAnchor = anchors[`right_${effect.anchor.toLowerCase()}`] || 
                             anchors[`left_${effect.anchor.toLowerCase()}`] || 
                             anchors[effect.anchor.toLowerCase()];
        
        return (
          <EffectItem 
            key={effect.id} 
            effect={effect} 
            anchorData={targetAnchor} 
            debugMode={debugMode}
          />
        );
      })}
    </>
  );
}
