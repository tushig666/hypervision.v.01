
"use client";

import React, { useRef, useState, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Box, Torus, Cylinder, Plane, Cone } from '@react-three/drei';
import { VFXEffect, TrackingAnchor, ProceduralFallback } from '@/engine/types';
import { AssetMetadata } from '@/engine/assets/registry';
import { useStudioStore } from '@/hooks/use-studio-store';
import * as THREE from 'three';
import { GLTFLoader } from 'three-stdlib';

interface AssetAttachmentProps {
  effect: VFXEffect;
  anchorData?: TrackingAnchor;
  asset: AssetMetadata;
  debugMode: boolean;
}

/**
 * PROCEDURAL FALLBACK RENDERER
 * Generates visible geometry when GLBs are offline or missing.
 */
function ProceduralRenderer({ fallback, effect }: { fallback: ProceduralFallback, effect: VFXEffect }) {
  const meshRef = useRef<THREE.Group>(null);
  
  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const t = clock.getElapsedTime();

    if (fallback.modifiers.includes('rotation')) {
      meshRef.current.rotation.y += 0.02;
    }
    if (fallback.modifiers.includes('orbit')) {
      meshRef.current.rotation.z += 0.01;
      meshRef.current.position.y += Math.sin(t * 2) * 0.001;
    }
    if (fallback.modifiers.includes('animate') && fallback.shape === 'plane') {
      meshRef.current.rotation.y = Math.sin(t * 2) * 0.2;
    }
  });

  const material = (
    <meshBasicMaterial 
      color={effect.params.color} 
      wireframe={!fallback.modifiers.includes('glow')}
      transparent
      opacity={effect.params.glow}
      toneMapped={false}
    />
  );

  return (
    <group ref={meshRef} position={fallback.anchorOffset}>
      {fallback.shape === 'torus' && (
        <>
          <Torus args={[0.3, 0.02, 16, 100]}>
            {material}
          </Torus>
          {fallback.modifiers.includes('spikes') && [0, 1, 2, 3, 4, 5].map(i => (
            <group key={i} rotation={[0, 0, (i / 6) * Math.PI * 2]}>
              <Cone args={[0.02, 0.1, 8]} position={[0, 0.35, 0]}>
                {material}
              </Cone>
            </group>
          ))}
        </>
      )}
      {fallback.shape === 'cylinder' && (
        <Cylinder args={[0.02, 0.02, 1, 16]}>
          {material}
        </Cylinder>
      )}
      {fallback.shape === 'plane' && (
        <group>
          <Plane args={[1, 2]} position={[0.6, 0, 0]} rotation={[0, -0.5, 0]}>
            {material}
          </Plane>
          <Plane args={[1, 2]} position={[-0.6, 0, 0]} rotation={[0, 0.5, 0]}>
            {material}
          </Plane>
        </group>
      )}
      {fallback.shape === 'box' && (
        <Box args={[0.5, 0.5, 0.5]}>
          {material}
        </Box>
      )}
    </group>
  );
}

/**
 * ATOMIC ASSET RENDERER
 * Swaps between Procedural Fallback and GLB Model.
 */
function ModelRenderer({ asset, effect }: { asset: AssetMetadata, effect: VFXEffect }) {
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const addLog = useStudioStore(state => state.addLog);

  useEffect(() => {
    if (!asset.path) {
      setStatus('error');
      return;
    }

    const loader = new GLTFLoader();
    loader.load(
      asset.path,
      (gltf) => {
        setScene(gltf.scene);
        setStatus('success');
      },
      undefined,
      () => {
        setStatus('error');
        addLog?.(`[Asset] Load error for ${asset.id}. Falling back to procedural.`, 'warn');
      }
    );
  }, [asset.path, asset.id, addLog]);

  if (status === 'success' && scene) {
    const clone = scene.clone();
    clone.scale.set(...asset.scale);
    clone.rotation.set(...asset.rotationOffset);
    clone.position.set(...asset.positionOffset);
    
    clone.traverse((child: any) => {
      if (child instanceof THREE.Mesh) {
        child.material = new THREE.MeshBasicMaterial({
          color: effect.params.color,
          transparent: true,
          opacity: 0.8,
          wireframe: false
        });
      }
    });
    return <primitive object={clone} />;
  }

  // Guaranteed Visual Fallback
  return <ProceduralRenderer fallback={asset.procedural || { shape: 'box', modifiers: ['glow'], anchorOffset: [0,0,0], scale: [1,1,1] }} effect={effect} />;
}

export function AssetAttachment({ effect, anchorData, asset, debugMode }: AssetAttachmentProps) {
  const groupRef = useRef<THREE.Group>(null);
  
  useFrame(() => {
    if (!groupRef.current) return;
    const hasTracking = anchorData && anchorData.confidence > 0.3;

    if (hasTracking && anchorData) {
      groupRef.current.position.set(anchorData.x, anchorData.y, anchorData.z);
      if (anchorData.rotation) {
        groupRef.current.quaternion.set(anchorData.rotation.x, anchorData.rotation.y, anchorData.rotation.z, anchorData.rotation.w);
      }
      groupRef.current.visible = true;
    } else {
      // Diagnostic position at center
      groupRef.current.position.set(0, 0, 0);
      groupRef.current.visible = true; 
    }
  });

  return (
    <group ref={groupRef}>
      <ModelRenderer asset={asset} effect={effect} />
    </group>
  );
}
