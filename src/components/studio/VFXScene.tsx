"use client";

import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sphere, Box, Torus, Sparkles, MeshDistortMaterial, MeshWobbleMaterial } from '@react-three/drei';
import { VFXEffect } from '@/engine/types';
import * as THREE from 'three';

interface VFXSceneProps {
  effects: VFXEffect[];
}

function EffectItem({ effect }: { effect: VFXEffect }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);

  const position = useMemo(() => {
    switch (effect.anchor) {
      case 'hand': return new THREE.Vector3(1.2, -0.4, 1.5);
      case 'head': return new THREE.Vector3(0, 1.8, 0);
      case 'back': return new THREE.Vector3(0, 0, -0.8);
      case 'body': return new THREE.Vector3(0, 0, 0);
      case 'eyes': return new THREE.Vector3(0, 1.6, 0.5);
      case 'fingers': return new THREE.Vector3(0.8, -0.2, 1.2);
      default: return new THREE.Vector3(0, 0, 0);
    }
  }, [effect.anchor]);

  useFrame((state) => {
    if (!meshRef.current || !groupRef.current) return;
    const t = state.clock.getElapsedTime();
    groupRef.current.position.y = position.y + Math.sin(t * 1.5) * 0.05;

    const intensity = effect.params.intensity || 1;

    if (effect.animation.includes('pulsing')) {
      const s = 1 + Math.sin(t * 4) * 0.15 * intensity;
      meshRef.current.scale.set(s, s, s);
    }
    if (effect.animation.includes('dynamic') || effect.animation.includes('swirling')) {
      meshRef.current.rotation.y += 0.04;
      meshRef.current.rotation.z += 0.02;
    }
  });

  const color = effect.params.color || '#ffffff';
  const emissiveIntensity = (effect.params.glow || 1) * 5;

  return (
    <group ref={groupRef} position={position}>
      {effect.type === 'shield' && (
        <Torus args={[0.7, 0.03, 24, 128]} ref={meshRef}>
           <MeshDistortMaterial 
             color={color} 
             speed={3} 
             distort={0.4} 
             transparent 
             opacity={0.6} 
             emissive={color}
             emissiveIntensity={emissiveIntensity}
           />
        </Torus>
      )}

      {effect.type === 'weapon' && (
        <group ref={meshRef}>
          <Box args={[0.08, 1.8, 0.08]}>
            <MeshWobbleMaterial 
              color={color} 
              factor={0.4} 
              speed={8} 
              emissive={color} 
              emissiveIntensity={emissiveIntensity * 2} 
            />
          </Box>
          <Sparkles count={50} scale={2} size={2} color={color} />
        </group>
      )}

      {(effect.type === 'aura' || effect.type === 'particles') && (
        <group ref={meshRef}>
          <Sphere args={[0.5, 64, 64]}>
            <MeshDistortMaterial 
              color={color} 
              speed={5} 
              distort={0.8} 
              transparent 
              opacity={0.4} 
              emissive={color}
              emissiveIntensity={emissiveIntensity}
            />
          </Sphere>
          <Sparkles count={100} scale={1.5} size={3} speed={2} color={color} />
        </group>
      )}

      {effect.type === 'wings' && (
        <group ref={meshRef}>
          <Box args={[2.5, 0.8, 0.02]} position={[1.4, 0.2, -0.2]} rotation={[0, -0.2, 0.4]}>
             <MeshDistortMaterial color={color} speed={2} distort={0.5} transparent opacity={0.6} emissive={color} emissiveIntensity={emissiveIntensity} />
          </Box>
          <Box args={[2.5, 0.8, 0.02]} position={[-1.4, 0.2, -0.2]} rotation={[0, 0.2, -0.4]}>
             <MeshDistortMaterial color={color} speed={2} distort={0.5} transparent opacity={0.6} emissive={color} emissiveIntensity={emissiveIntensity} />
          </Box>
        </group>
      )}

      <pointLight intensity={intensity * 2} distance={5} color={color} />
    </group>
  );
}

export function VFXScene({ effects }: VFXSceneProps) {
  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 5, 5]} intensity={1} color="#ffffff" />
      
      {effects.filter(e => e.active).map((effect) => (
        <EffectItem key={effect.id} effect={effect} />
      ))}
    </>
  );
}
