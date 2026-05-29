
"use client";

import React, { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sphere, Box, Torus, Float, MeshDistortMaterial, MeshWobbleMaterial } from '@react-three/drei';
import { VFXEffect } from '@/engine/types';
import * as THREE from 'three';

interface VFXSceneProps {
  effects: VFXEffect[];
}

function EffectItem({ effect }: { effect: VFXEffect }) {
  const meshRef = React.useRef<THREE.Mesh>(null);

  // Simple anchor mapping for demonstration
  const position = useMemo(() => {
    switch (effect.anchor) {
      case 'hand': return new THREE.Vector3(0.6, -0.2, 0.5);
      case 'head': return new THREE.Vector3(0, 0.8, 0);
      case 'back': return new THREE.Vector3(0, 0, -0.5);
      case 'body': return new THREE.Vector3(0, 0, 0);
      case 'eyes': return new THREE.Vector3(0, 0.7, 0.2);
      default: return new THREE.Vector3(0, 0, 0);
    }
  }, [effect.anchor]);

  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.getElapsedTime();
    
    // Animate based on animation styles
    if (effect.animation.includes('pulsing')) {
      const s = 1 + Math.sin(t * 3) * 0.1;
      meshRef.current.scale.set(s, s, s);
    }
    if (effect.animation.includes('orbiting')) {
      meshRef.current.position.x = position.x + Math.sin(t * 2) * 0.3;
      meshRef.current.position.z = position.z + Math.cos(t * 2) * 0.3;
    }
    if (effect.animation.includes('dynamic') || effect.animation.includes('swirling')) {
      meshRef.current.rotation.y += 0.02;
      meshRef.current.rotation.z += 0.01;
    }
  });

  const color = effect.material.includes('red') ? '#ff4d4d' : 
                effect.material.includes('blue') ? '#477aff' : 
                effect.material.includes('neon') ? '#00bfff' : '#ffffff';

  return (
    <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
      <group position={position}>
        {effect.type === 'shield' && (
          <Torus args={[0.5, 0.02, 16, 100]} ref={meshRef}>
             <MeshDistortMaterial color={color} speed={2} distort={0.4} transparent opacity={0.6} />
          </Torus>
        )}
        {effect.type === 'weapon' && (
          <Box args={[0.1, 1.2, 0.1]} ref={meshRef}>
            <MeshWobbleMaterial color={color} factor={0.2} speed={5} emissive={color} emissiveIntensity={2} />
          </Box>
        )}
        {(effect.type === 'aura' || effect.type === 'particles') && (
          <Sphere args={[0.3, 32, 32]} ref={meshRef}>
            <MeshDistortMaterial color={color} speed={4} distort={0.6} transparent opacity={0.4} />
          </Sphere>
        )}
        {effect.type === 'wings' && (
          <group ref={meshRef}>
            <Box args={[1.5, 0.5, 0.05]} position={[0.8, 0, 0]} rotation={[0, 0, 0.2]}>
               <MeshDistortMaterial color={color} speed={1} distort={0.3} transparent opacity={0.5} />
            </Box>
            <Box args={[1.5, 0.5, 0.05]} position={[-0.8, 0, 0]} rotation={[0, 0, -0.2]}>
               <MeshDistortMaterial color={color} speed={1} distort={0.3} transparent opacity={0.5} />
            </Box>
          </group>
        )}
      </group>
    </Float>
  );
}

export function VFXScene({ effects }: VFXSceneProps) {
  return (
    <>
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} intensity={1} color="#477aff" />
      <spotLight position={[-10, 10, 10]} angle={0.15} penumbra={1} intensity={2} color="#00bfff" />
      
      {effects.filter(e => e.active).map((effect) => (
        <EffectItem key={effect.id} effect={effect} />
      ))}
    </>
  );
}
