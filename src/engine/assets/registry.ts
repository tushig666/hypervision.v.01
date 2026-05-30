
/**
 * @fileOverview Semantic Asset Layer & Registry.
 * Ensures every intent has a visual representation (GLB or Procedural).
 */

import { AssetMetadata } from './registry.types';
import { ProceduralFallback } from '../types';

export interface AssetMetadataExtended extends AssetMetadata {
  procedural?: ProceduralFallback;
}

const BASE_URL = 'https://vazxmixjsiawhamofees.supabase.co/storage/v1/object/public/models';

export const ASSET_REGISTRY: Record<string, AssetMetadataExtended> = {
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
 * AI IMAGINATION LAYER (Semantic Mapping Table)
 */
export const semanticMap: Record<string, Partial<ProceduralFallback>> = {
  crown: {
    shape: "torus",
    modifiers: ["spikes", "glow", "orbit"],
    anchorOffset: [0, 0.4, 0],
    scale: [0.3, 0.3, 0.3]
  },
  wings: {
    shape: "plane",
    modifiers: ["glow", "animate"],
    anchorOffset: [0, 0, -0.2],
    scale: [1.5, 2.0, 1.0]
  },
  cigarette: {
    shape: "cylinder",
    modifiers: ["glow"],
    anchorOffset: [0, 0, 0],
    scale: [0.02, 0.2, 0.02]
  },
  portal: {
    shape: "torus",
    modifiers: ["glow", "rotation"],
    anchorOffset: [0, 0, 0],
    scale: [1.2, 1.2, 0.1]
  }
};

/**
 * ASSET RESOLVER (The Engine's Imagination)
 * 1. Check GLB Registry
 * 2. Check Semantic Imagination Table
 * 3. Return Absolute Default Mesh
 */
export function resolveAsset(assetKey: string): AssetMetadataExtended {
  const key = assetKey.toLowerCase();
  
  // STEP 3.1: GLB Check
  if (ASSET_REGISTRY[key]) return ASSET_REGISTRY[key];

  // STEP 3.2: Semantic Imagination Check
  const semantic = Object.keys(semanticMap).find(k => key.includes(k));
  if (semantic) {
    const data = semanticMap[semantic];
    return {
      id: key,
      type: 'spatial',
      scale: [1, 1, 1],
      positionOffset: [0, 0, 0],
      rotationOffset: [0, 0, 0],
      anchor: 'head', // Default anchor for unknown semantic matches
      procedural: {
        shape: data.shape || 'box',
        modifiers: data.modifiers || ['glow'],
        anchorOffset: data.anchorOffset || [0, 0, 0],
        scale: data.scale || [1, 1, 1]
      }
    };
  }

  // STEP 3.3: Absolute Default Mesh (The Spatial Beacon)
  return {
    id: 'spatial-beacon',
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
