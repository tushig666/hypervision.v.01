
"use client";

import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Box, Torus, Cylinder, Plane, Cone } from '@react-three/drei';
import { VFXEffect, TrackingAnchor, ProceduralFallback } from '@/engine/types';
import { AssetMetadataExtended } from '@/engine/assets/registry';
import { useStudioStore } from '@/hooks/use-studio-store';
import * as THREE from 'three';
import { GLTFLoader } from 'three-stdlib';

interface AssetAttachmentProps {
  effect: VFXEffect;
  anchorData?: TrackingAnchor;
  asset: AssetMetadataExtended;
  debugMode: boolean;
}

/**
 * PROCEDURAL FALLBACK RENDERER
 * Generates visible geometry when GLBs are offline or missing.
 * NO EMPTY RESULTS ALLOWED.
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
      meshRef.current.position.y += Math.sin(t * 2) * 0.05;
    }
    if (fallback.modifiers.includes('animate') && fallback.shape === 'plane') {
      meshRef.current.rotation.y = Math.sin(t * 2) * 0.2;
    }
  });

  const material = (
    <meshBasicMaterial 
      color={effect.params.color || '#477aff'} 
      wireframe={!fallback.modifiers.includes('glow')}
      transparent
      opacity={effect.params.glow || 0.8}
      toneMapped={false}
      depthTest={false} // Ensure it shows through the video layer if needed
    />
  );

  return (
    <group ref={meshRef} position={fallback.anchorOffset} scale={fallback.scale}>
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
      {/* Universal emergency primitive */}
      {(!fallback.shape || fallback.shape === 'custom') && (
        <Box args={[0.2, 0.2, 0.2]}>
          {material}
        </Box>
      )}
    </group>
  );
}

/**
 * ATOMIC ASSET RENDERER
 * Swaps between Procedural Fallback and GLB Model.
 * NO EMPTY RESULTS ALLOWED.
 */
function ModelRenderer({ asset, effect }: { asset: AssetMetadataExtended, effect: VFXEffect }) {
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');

  useEffect(() => {
    // If there is no path, we are in procedural mode already
    if (!asset.path) {
      setStatus('error');
      return;
    }

    const loader = new GLTFLoader();
    const timeout = setTimeout(() => {
      if (status === 'loading') {
        setStatus('error');
      }
    }, 5000);

    loader.load(
      asset.path,
      (gltf) => {
        clearTimeout(timeout);
        setScene(gltf.scene);
        setStatus('success');
      },
      undefined,
      () => {
        clearTimeout(timeout);
        setStatus('error');
      }
    );

    return () => clearTimeout(timeout);
  }, [asset.path, asset.id]);

  // If loading or success with scene, return the model
  if (status === 'success' && scene) {
    const clone = scene.clone();
    clone.scale.set(...asset.scale);
    clone.rotation.set(...asset.rotationOffset);
    clone.position.set(...asset.positionOffset);
    
    clone.traverse((child: any) => {
      if (child instanceof THREE.Mesh) {
        child.material = new THREE.MeshBasicMaterial({
          color: effect.params.color || '#477aff',
          transparent: true,
          opacity: 0.8,
          wireframe: false,
          depthTest: false
        });
      }
    });
    return <primitive object={clone} />;
  }

  // ABSOLUTE VISUAL GUARANTEE: Never return null
  return (
    <ProceduralRenderer 
      fallback={asset.procedural || { 
        shape: 'box', 
        modifiers: ['glow', 'rotation'], 
        anchorOffset: [0,0,0], 
        scale: [0.5, 0.5, 0.5] 
      }} 
      effect={effect} 
    />
  );
}

export function AssetAttachment({ effect, anchorData, asset, debugMode }: AssetAttachmentProps) {
  const groupRef = useRef<THREE.Group>(null);
  
  useFrame(() => {
    if (!groupRef.current) return;
    
    const hasTracking = anchorData && anchorData.confidence > 0.3;

    if (hasTracking && anchorData) {
      groupRef.current.position.lerp(new THREE.Vector3(anchorData.x, anchorData.y, anchorData.z), 0.2);
      
      if (anchorData.rotation) {
        const targetQuat = new THREE.Quaternion(anchorData.rotation.x, anchorData.rotation.y, anchorData.rotation.z, anchorData.rotation.w);
        groupRef.current.quaternion.slerp(targetQuat, 0.2);
      }
      groupRef.current.visible = true;
    } else {
      // Diagnostic position at center - ALWAYS VISIBLE if tracking is lost
      groupRef.current.position.lerp(new THREE.Vector3(0, 0, 0), 0.1);
      groupRef.current.visible = true; 
    }
  });

  return (
    <group ref={groupRef}>
      <ModelRenderer asset={asset} effect={effect} />
    </group>
  );
}
