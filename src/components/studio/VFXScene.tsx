
"use client";

import React, { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Box, Sphere, AxesHelper } from '@react-three/drei';
import { VFXEffect, TrackingAnchor } from '@/engine/types';
import * as THREE from 'three';

interface AttachmentComponentProps {
  effect: VFXEffect;
  anchorData?: TrackingAnchor;
  debugMode?: boolean;
}

/**
 * AttachmentComponent
 * Handles the smooth interpolation of a 3D object to a tracking anchor.
 * Features: Temporal stabilization, confidence filtering, and visual debug markers.
 */
function AttachmentComponent({ effect, anchorData, debugMode }: AttachmentComponentProps) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  
  // Smoothing state (Persistent across renders)
  const [smoothedPos] = useState(() => new THREE.Vector3());
  const [visibility, setVisibility] = useState(0);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    // 1. CONFIDENCE & STABILIZATION
    const hasData = anchorData && anchorData.confidence > 0.6;
    const targetVisibility = hasData ? 1 : 0;
    
    // Smoothly fade visibility
    setVisibility(v => THREE.MathUtils.lerp(v, targetVisibility, 0.15));
    groupRef.current.visible = visibility > 0.01;
    groupRef.current.scale.setScalar(visibility);

    if (hasData && anchorData) {
      // 2. COORDINATE SMOOTHING (Exponential Moving Average)
      // We use a high alpha (0.4) for responsiveness and low delta jitter
      const targetPos = new THREE.Vector3(anchorData.x, anchorData.y, anchorData.z);
      smoothedPos.lerp(targetPos, 0.4);
      groupRef.current.position.copy(smoothedPos);

      // 3. BASE ANIMATION (Pulse/Rotate)
      if (meshRef.current) {
        const t = state.clock.getElapsedTime();
        const intensity = effect.params.intensity || 1;
        meshRef.current.rotation.y += 0.5 * delta * intensity;
        meshRef.current.rotation.z += 0.2 * delta * intensity;
        
        const scale = 1 + Math.sin(t * 5) * 0.1 * intensity;
        meshRef.current.scale.set(scale, scale, scale);
      }
    }
  });

  const color = effect.params.color || '#477aff';
  const emissiveIntensity = (effect.params.glow || 1) * 2;

  return (
    <group ref={groupRef}>
      {/* 4. THE 3D ATTACHMENT (PHASE 2: VISIBLE CUBE) */}
      <Box ref={meshRef} args={[0.4, 0.4, 0.4]}>
        <meshStandardMaterial 
          color={color} 
          emissive={color} 
          emissiveIntensity={emissiveIntensity}
          transparent
          opacity={0.8}
          roughness={0.1}
          metalness={0.8}
        />
        {/* Debug Axis Helper attached to the anchor center */}
        {debugMode && <primitive object={new THREE.AxesHelper(0.6)} />}
      </Box>

      {/* Point light to illuminate the hand region */}
      <pointLight intensity={1 * effect.params.intensity} distance={5} color={color} />
      
      {/* Debug Indicator (Always visible when tracking is active) */}
      {debugMode && (
        <Sphere args={[0.05, 16, 16]}>
          <meshBasicMaterial color="#ffffff" />
        </Sphere>
      )}
    </group>
  );
}

interface VFXSceneProps {
  effects: VFXEffect[];
  anchors: Record<string, TrackingAnchor>;
  debugMode?: boolean;
}

export function VFXScene({ effects, anchors, debugMode }: VFXSceneProps) {
  return (
    <>
      <ambientLight intensity={0.4} />
      <pointLight position={[5, 5, 5]} intensity={1.5} />
      <Environment lightIntensity={0.5} />
      
      {effects.filter(e => e.active).map((effect) => {
        // Resolve target anchor (Wrist is the primary Phase 2 target)
        // We look for specific handedness or fallback to generic 'hand'
        const targetKey = effect.anchor.includes('_') ? effect.anchor : `right_${effect.anchor}`;
        const anchorData = anchors[targetKey] || anchors[`left_${effect.anchor}`] || anchors[effect.anchor];
        
        return (
          <AttachmentComponent 
            key={effect.id} 
            effect={effect} 
            anchorData={anchorData} 
            debugMode={debugMode}
          />
        );
      })}
    </>
  );
}

// Internal Environment setup to avoid external deps if not loaded
function Environment({ lightIntensity }: { lightIntensity: number }) {
  return (
    <>
      <directionalLight position={[10, 10, 10]} intensity={lightIntensity} />
      <directionalLight position={[-10, 5, 10]} intensity={lightIntensity * 0.5} />
    </>
  );
}
