
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { GLTFLoader } from 'three-stdlib';
import * as THREE from 'three';
import { useStudioStore } from '@/hooks/use-studio-store';

/**
 * ISOLATION RENDERING COMPONENT
 * Bypasses all tracking, anchors, and AI logic to test core WebGL rendering.
 */
function IsolatedCrown() {
  const { scene: rootScene } = useThree();
  const [model, setModel] = useState<THREE.Group | null>(null);
  const [auditDone, setAuditDone] = useState(false);
  const { addLog } = useStudioStore();

  const assetUrl = 'https://vazxmixjsiawhamofees.supabase.co/storage/v1/object/public/models/crown/model.glb';

  useEffect(() => {
    const loader = new GLTFLoader();
    loader.load(
      assetUrl,
      (gltf) => {
        const scene = gltf.scene;
        
        // 1. FORCED MATERIAL OVERRIDE (Pure Red Basic)
        const redMaterial = new THREE.MeshBasicMaterial({ 
          color: 0xff0000, 
          wireframe: false,
          depthTest: false,
          depthWrite: false
        });

        scene.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.material = redMaterial;
            mesh.visible = true;
          }
        });

        // 2. FORCED SPATIALS
        scene.position.set(0, 0, 0);
        scene.rotation.set(0, 0, 0);
        scene.scale.set(10, 10, 10);
        scene.visible = true;

        setModel(scene);
        addLog(`[Isolation] GLB LOADED: ${assetUrl}`, 'info');
      },
      undefined,
      (err) => {
        addLog(`[Isolation] GLB FAILED: ${err.message}`, 'error');
      }
    );
  }, [addLog]);

  // 3. RUNTIME AUDIT
  useEffect(() => {
    if (model && !auditDone) {
      let meshCount = 0;
      let materialCount = new Set();
      
      model.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          meshCount++;
          materialCount.add((child as THREE.Mesh).material);
        }
      });

      const stats = [
        `[Isolation] Scene Children: ${rootScene.children.length}`,
        `[Isolation] Mesh Count: ${meshCount}`,
        `[Isolation] Material Count: ${materialCount.size}`,
        `[Isolation] Scale: [${model.scale.x}, ${model.scale.y}, ${model.scale.z}]`,
        `[Isolation] Position: [${model.position.x}, ${model.position.y}, ${model.position.z}]`,
        `[Isolation] Visibility State: ${model.visible}`
      ];

      stats.forEach(s => addLog(s, 'ai'));
      setAuditDone(true);
    }
  }, [model, auditDone, rootScene, addLog]);

  if (!model) return null;

  return <primitive object={model} />;
}

export function VFXScene() {
  return (
    <>
      <ambientLight intensity={1.5} />
      <pointLight position={[10, 10, 10]} intensity={2} />
      <IsolatedCrown />
    </>
  );
}
