'use client';

/**
 * @fileOverview Layer 3 — Procedural Imagination Layer.
 * R3F Components that guarantee visual presence for missing assets.
 */

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Torus, Cylinder, Plane, Sphere, Cone, Box } from '@react-three/drei';
import * as THREE from 'three';
import { ProceduralFallback } from '../types';

interface ProceduralMeshProps {
  fallback: ProceduralFallback;
  color?: string;
}

export function ProceduralMesh({ fallback, color = '#477aff' }: ProceduralMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();

    if (fallback.modifiers.includes('rotation')) {
      groupRef.current.rotation.y += 0.02;
    }
    if (fallback.modifiers.includes('orbit')) {
      groupRef.current.rotation.z += 0.01;
      groupRef.current.position.y += Math.sin(t * 2) * 0.05;
    }
    if (fallback.modifiers.includes('animate')) {
      if (fallback.shape === 'plane') {
        groupRef.current.rotation.y = Math.sin(t * 2) * 0.2;
      }
    }
  });

  const material = (
    <meshBasicMaterial 
      color={color} 
      wireframe={!fallback.modifiers.includes('glow')}
      transparent
      opacity={0.8}
      toneMapped={false}
      depthTest={false}
    />
  );

  return (
    <group ref={groupRef} position={fallback.anchorOffset} scale={fallback.scale}>
      {fallback.shape === 'torus' && (
        <group>
          <Torus args={[0.3, 0.02, 16, 100]}>
            {material}
          </Torus>
          {fallback.modifiers.includes('spikes') && Array.from({ length: 8 }).map((_, i) => (
            <group key={i} rotation={[0, 0, (i / 8) * Math.PI * 2]}>
              <Cone args={[0.02, 0.1, 8]} position={[0, 0.35, 0]}>
                {material}
              </Cone>
            </group>
          ))}
        </group>
      )}

      {fallback.shape === 'cylinder' && (
        <Cylinder args={[0.02, 0.02, 0.8, 16]}>
          {material}
        </Cylinder>
      )}

      {fallback.shape === 'plane' && (
        <group>
          <Plane args={[1, 1.5]} position={[0.6, 0, 0]} rotation={[0, -0.5, 0]}>
            {material}
          </Plane>
          <Plane args={[1, 1.5]} position={[-0.6, 0, 0]} rotation={[0, 0.5, 0]}>
            {material}
          </Plane>
        </group>
      )}

      {fallback.shape === 'box' && (
        <Box args={[0.4, 0.4, 0.4]}>
          {material}
        </Box>
      )}

      {fallback.shape === 'custom' && (
        <Sphere args={[0.2, 16, 16]}>
          {material}
        </Sphere>
      )}
    </group>
  );
}
