
/**
 * @fileOverview Semantic Asset Layer & Registry.
 * Ensures every intent has a visual representation (GLB or Procedural).
 */

import { ProceduralFallback } from '../types';

export interface AssetMetadata {
  id: string;
  type: 'weapon' | 'armor' | 'wings' | 'accessory' | 'environment' | 'spatial';
  path?: string;
  scale: [number, number, number];
  positionOffset: [number, number, number];
  rotationOffset: [number, number, number];
  anchor: string;
  procedural?: ProceduralFallback;
}

const BASE_URL = 'https://vazxmixjsiawhamofees.supabase.co/storage/v1/object/public/models';

export const ASSET_REGISTRY: Record<string, AssetMetadata> = {
  'sword': {
    id: 'sword',
    type: 'weapon',
    path: `${BASE_URL}/sword.glb`,
    scale: [1.2, 1.2, 1.2],
    positionOffset: [0, 0, 0],
    rotationOffset: [Math.PI / 2, 0, -Math.PI / 2],
    anchor: 'hand'
  },
  'shield': {
    id: 'shield',
    type: 'accessory',
    path: `${BASE_URL}/shield.glb`,
    scale: [0.8, 0.8, 0.8],
    positionOffset: [0, 0, 0.2],
    rotationOffset: [0, Math.PI, 0],
    anchor: 'wrist'
  },
  'crown': {
    id: 'crown',
    type: 'accessory',
    path: `${BASE_URL}/crown.glb`,
    scale: [0.5, 0.5, 0.5],
    positionOffset: [0, 0.3, 0],
    rotationOffset: [0, 0, 0],
    anchor: 'head'
  },
  'wings': {
    id: 'wings',
    type: 'wings',
    path: `${BASE_URL}/wings.glb`,
    scale: [2.0, 2.0, 2.0],
    positionOffset: [0, 0, -0.2],
    rotationOffset: [0, 0, 0],
    anchor: 'back'
  }
};

/**
 * SEMANTIC RESOLVER
 * Guarantees a visual blueprint even if the exact GLB is missing.
 */
export function resolveAsset(assetKey: string): AssetMetadata {
  const key = assetKey.toLowerCase();
  
  // 1. Check Direct Registry
  if (ASSET_REGISTRY[key]) return ASSET_REGISTRY[key];

  // 2. Semantic Fallbacks (Patterns)
  if (key.includes('sword') || key.includes('blade') || key.includes('knife')) {
    return {
      ...ASSET_REGISTRY.sword,
      id: key,
      procedural: {
        shape: 'cylinder',
        modifiers: ['glow', 'rotation'],
        anchorOffset: [0, 0, 0],
        scale: [0.05, 0.8, 0.05]
      }
    };
  }

  if (key.includes('crown') || key.includes('halo') || key.includes('ring')) {
    return {
      ...ASSET_REGISTRY.crown,
      id: key,
      procedural: {
        shape: 'torus',
        modifiers: ['spikes', 'glow', 'orbit'],
        anchorOffset: [0, 0.4, 0],
        scale: [0.3, 0.3, 0.3]
      }
    };
  }

  if (key.includes('wing') || key.includes('cape')) {
    return {
      ...ASSET_REGISTRY.wings,
      id: key,
      procedural: {
        shape: 'plane',
        modifiers: ['glow', 'animate'],
        anchorOffset: [0, 0, -0.2],
        scale: [1.5, 2.0, 1.0]
      }
    };
  }

  // 3. Absolute Universal Fallback (Spatial Beacon)
  return {
    id: 'unknown-beacon',
    type: 'spatial',
    scale: [1, 1, 1],
    positionOffset: [0, 0, 0],
    rotationOffset: [0, 0, 0],
    anchor: 'head',
    procedural: {
      shape: 'torus',
      modifiers: ['glow', 'orbit'],
      anchorOffset: [0, 0, 0],
      scale: [0.2, 0.2, 0.2]
    }
  };
}
