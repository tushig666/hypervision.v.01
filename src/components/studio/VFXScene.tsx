
"use client";

import React, { useEffect } from 'react';
import { useGLTF, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';

function DiagnosticCrown() {
  // Loading from the pmndrs market mirror
  const { scene } = useGLTF('https://vazxmixjsiawhamofees.supabase.co/storage/v1/object/public/models/crown/model.gltf');
  
  useEffect(() => {
    let meshCount = 0;
    const materials = new Set();
    
    scene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        meshCount++;
        if (child.material) {
          if (Array.isArray(child.material)) {
            child.material.forEach(m => materials.add(m));
          } else {
            materials.add(child.material);
          }
        }
      }
    });

    const box = new THREE.Box3().setFromObject(scene);
    const size = new THREE.Vector3();
    box.getSize(size);

    // DIRECT RUNTIME EVIDENCE
    console.log('--- HYPERVISION DIAGNOSTIC AUDIT ---');
    console.log('Asset: Crown');
    console.log('Mesh Count:', meshCount);
    console.log('Material Count:', materials.size);
    console.log('Bounding Box Size:', size);
    console.log('Position:', scene.position);
    console.log('Visible:', scene.visible);
    console.log('------------------------------------');
  }, [scene]);

  return (
    <primitive 
      object={scene} 
      position={[0, 0, 0]} 
      scale={[1, 1, 1]} 
      rotation={[0, 0, 0]} 
    />
  );
}

export function VFXScene() {
  return (
    <>
      <ambientLight intensity={1.5} />
      <pointLight position={[10, 10, 10]} intensity={2.0} />
      <DiagnosticCrown />
    </>
  );
}
