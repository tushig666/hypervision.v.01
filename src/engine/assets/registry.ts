
/**
 * @fileOverview Tiered Asset Resolution Engine.
 * Ensures every intent has a visual representation (GLB, Semantic, or Default).
 */

import { AssetMetadata } from './registry.types';
import { ProceduralFallback } from '../types';

export interface AssetMetadataExtended extends AssetMetadata {
  procedural?: ProceduralFallback;
}

const BASE_URL = 'https://vazxmixjsiawhamofees.supabase.co/storage/v1/object/public/models';

/**
 * TIER 1: LOCAL REGISTRY
 * Verified Production-Grade GLB Assets.
 */
export const LOCAL_REGISTRY: Record<string, AssetMetadataExtended> = {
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
 * TIER 2: SEMANTIC IMAGINATION LAYER (HF Search Fallback)
 * Geometric blueprints for common VFX concepts.
 */
export const SEMANTIC_SEARCH_MAP: Record<string, Partial<ProceduralFallback>> = {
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
  },
  aura: {
    shape: "torus",
    modifiers: ["glow", "orbit", "rotation"],
    anchorOffset: [0, 0, 0],
    scale: [0.8, 0.8, 0.8]
  }
};

/**
 * ASSET RESOLVER (The Visual Guarantee)
 * 1. Check Local GLB Registry.
 * 2. Search Semantic Table (Imagination Layer).
 * 3. Return Absolute Procedural Default.
 */
export function resolveAsset(name: string): AssetMetadataExtended {
  const key = name.toLowerCase();
  
  // STEP 1: Local Registry Check
  if (LOCAL_REGISTRY[key]) return LOCAL_REGISTRY[key];

  // STEP 2: Semantic Imagination Search
  const semantic = Object.keys(SEMANTIC_SEARCH_MAP).find(k => key.includes(k));
  if (semantic) {
    const data = SEMANTIC_SEARCH_MAP[semantic];
    return {
      id: key,
      type: 'spatial',
      scale: [1, 1, 1],
      positionOffset: [0, 0, 0],
      rotationOffset: [0, 0, 0],
      anchor: 'head',
      procedural: {
        shape: data.shape || 'box',
        modifiers: data.modifiers || ['glow'],
        anchorOffset: data.anchorOffset || [0, 0, 0],
        scale: data.scale || [1, 1, 1]
      }
    };
  }

  // STEP 3: Absolute Procedural Fallback (No-Null Guarantee)
  return {
    id: `procedural-${key}`,
    type: 'other',
    scale: [1, 1, 1],
    positionOffset: [0, 0, 0],
    rotationOffset: [0, 0, 0],
    anchor: 'head',
    procedural: {
      shape: 'box',
      modifiers: ['glow', 'rotation'],
      anchorOffset: [0, 0, 0],
      scale: [0.2, 0.2, 0.2]
    }
  };
}
