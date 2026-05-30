'use client';

/**
 * @fileOverview Layer 3 — Procedural Imagination Layer.
 * R3F Components that guarantee visual presence for missing assets.
 * Enhanced for Semantic Visual Inference (Materials, Cigarette, Smoke).
 */

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Torus, Cylinder, Plane, Sphere, Cone, Box } from '@react-three/drei';
import * as THREE from 'three';
import { ProceduralFallback } from '../types';

interface ProceduralMeshProps {
  fallback: ProceduralFallback;
  color?: string;
  isLoading?: boolean;
  roughness?: number;
  metalness?: number;
  opacity?: number;
}

export function ProceduralMesh({ 
  fallback, 
  color = '#477aff', 
  isLoading = false,
  roughness = 0.5,
  metalness = 0.5,
  opacity = 0.8
}: ProceduralMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const smokeParticles = useRef<THREE.Points>(null);
  
  const smokePositions = useMemo(() => {
    const pos = new Float32Array(20 * 3);
    for (let i = 0; i < 20; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 0.1;
      pos[i * 3 + 1] = Math.random() * 0.5;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 0.1;
    }
    return pos;
  }, []);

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
    
    // Smoke animation
    if (smokeParticles.current) {
      const positions = smokeParticles.current.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < 20; i++) {
        positions[i * 3 + 1] += 0.005;
        if (positions[i * 3 + 1] > 0.5) {
          positions[i * 3 + 1] = 0;
          positions[i * 3] = (Math.random() - 0.5) * 0.1;
          positions[i * 3 + 2] = (Math.random() - 0.5) * 0.1;
        }
      }
      smokeParticles.current.geometry.attributes.position.needsUpdate = true;
    }

    // Pulse effect if loading
    if (isLoading) {
      const scale = 1 + Math.sin(t * 10) * 0.05;
      groupRef.current.scale.set(fallback.scale[0] * scale, fallback.scale[1] * scale, fallback.scale[2] * scale);
    }
  });

  const material = (
    <meshStandardMaterial 
      color={color} 
      emissive={color}
      emissiveIntensity={isLoading ? 2 : (fallback.modifiers.includes('glow') ? 1 : 0.2)}
      wireframe={isLoading}
      transparent
      opacity={opacity}
      roughness={roughness}
      metalness={metalness}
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

      {fallback.shape === 'cigarette' && (
        <group rotation={[Math.PI / 2, 0, 0]}>
          {/* Main Body (Paper) */}
          <Cylinder args={[0.02, 0.02, 0.6, 16]} position={[0, 0.1, 0]}>
            <meshStandardMaterial color="#FFFFFF" roughness={1} metalness={0} />
          </Cylinder>
          {/* Filter Tip */}
          <Cylinder args={[0.021, 0.021, 0.2, 16]} position={[0, -0.3, 0]}>
            <meshStandardMaterial color="#CC8844" roughness={0.8} metalness={0} />
          </Cylinder>
          {/* Glowing Tip */}
          <Sphere args={[0.02, 16, 16]} position={[0, 0.4, 0]}>
            <meshStandardMaterial color="#FF4400" emissive="#FF4400" emissiveIntensity={5} toneMapped={false} />
          </Sphere>
        </group>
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

      {(fallback.shape === 'custom' || fallback.modifiers.includes('smoke')) && (
        <points ref={smokeParticles}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={20}
              array={smokePositions}
              itemSize={3}
            />
          </bufferGeometry>
          <pointsMaterial color="#AAAAAA" size={0.05} transparent opacity={0.4} />
        </points>
      )}

      {!['torus', 'cylinder', 'cigarette', 'plane', 'box'].includes(fallback.shape) && (
        <Sphere args={[0.25, 16, 16]}>
          {material}
        </Sphere>
      )}
    </group>
  );
}
