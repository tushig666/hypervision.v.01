'use client';

/**
 * @fileOverview Layer 3 — Procedural Imagination Layer.
 * R3F Components that guarantee visual presence for missing assets.
 * Enhanced for high visibility and reliable rendering.
 */

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Torus, Cylinder, Plane, Sphere, Cone, Box } from '@react-three/drei';
import * as THREE from 'three';
import { ProceduralFallback } from '../types';

interface ProceduralMeshProps {
  fallback: ProceduralFallback;
  color?: string;
  isLoading?: boolean;
}

export function ProceduralMesh({ fallback, color = '#477aff', isLoading = false }: ProceduralMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  
  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();

    if (fallback.modifiers.includes('rotation')) {
      groupRef.current.rotation.y += 0.03;
    }
    if (fallback.modifiers.includes('orbit')) {
      groupRef.current.rotation.z += 0.02;
      groupRef.current.position.y += Math.sin(t * 3) * 0.02;
    }
    if (fallback.modifiers.includes('animate')) {
      if (fallback.shape === 'plane') {
        groupRef.current.rotation.y = Math.sin(t * 2) * 0.3;
      }
    }
    
    // Pulse effect if loading
    if (isLoading) {
      const scale = 1 + Math.sin(t * 10) * 0.05;
      groupRef.current.scale.set(fallback.scale[0] * scale, fallback.scale[1] * scale, fallback.scale[2] * scale);
    }
  });

  // HIGH VISIBILITY EMISSIVE MATERIAL
  const material = (
    <meshStandardMaterial 
      color={color} 
      emissive={color}
      emissiveIntensity={isLoading ? 2 : 1}
      wireframe={isLoading}
      transparent
      opacity={0.8}
      toneMapped={false}
      side={THREE.DoubleSide}
    />
  );

  return (
    <group ref={groupRef} position={fallback.anchorOffset} scale={fallback.scale}>
      {fallback.shape === 'torus' && (
        <group>
          <Torus args={[0.3, 0.03, 16, 100]}>
            {material}
          </Torus>
          {fallback.modifiers.includes('spikes') && Array.from({ length: 8 }).map((_, i) => (
            <group key={i} rotation={[0, 0, (i / 8) * Math.PI * 2]}>
              <Cone args={[0.025, 0.15, 8]} position={[0, 0.35, 0]}>
                {material}
              </Cone>
            </group>
          ))}
        </group>
      )}

      {fallback.shape === 'cylinder' && (
        <Cylinder args={[0.03, 0.03, 0.8, 16]}>
          {material}
        </Cylinder>
      )}

      {fallback.shape === 'plane' && (
        <group>
          <Plane args={[1.2, 1.8]} position={[0.6, 0, 0]} rotation={[0, -0.6, 0]}>
            {material}
          </Plane>
          <Plane args={[1.2, 1.8]} position={[-0.6, 0, 0]} rotation={[0, 0.6, 0]}>
            {material}
          </Plane>
        </group>
      )}

      {fallback.shape === 'box' && (
        <Box args={[0.5, 0.5, 0.5]}>
          {material}
        </Box>
      )}

      {fallback.shape === 'custom' && (
        <Sphere args={[0.25, 16, 16]}>
          {material}
        </Sphere>
      )}
    </group>
  );
}
