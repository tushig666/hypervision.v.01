
'use client';

/**
 * @fileOverview Layer 1 — Local Asset Registry.
 */

import { EffectType, ProceduralFallback } from '../types';

export interface AssetMetadata {
  id: string;
  type: EffectType;
  path: string;
  scale: [number, number, number];
  positionOffset: [number, number, number];
  rotationOffset: [number, number, number];
  anchor: string;
  procedural?: ProceduralFallback;
}

const BASE_URL = 'https://vazxmixjsiawhamofees.supabase.co/storage/v1/object/public/models';

export const LOCAL_REGISTRY: Record<string, AssetMetadata> = {
  'sword': {
    id: 'sword',
    type: 'weapon',
    path: `${BASE_URL}/sword.glb`,
    scale: [1, 1, 1],
    positionOffset: [0, 0, 0],
    rotationOffset: [0, 0, 0],
    anchor: 'hand'
  },
  'shield': {
    id: 'shield',
    type: 'shield',
    path: `${BASE_URL}/shield.glb`,
    scale: [0.8, 0.8, 0.8],
    positionOffset: [0, 0, 0],
    rotationOffset: [0, 0, 0],
    anchor: 'wrist'
  },
  'crown': {
    id: 'crown',
    type: 'aura',
    path: `${BASE_URL}/crown.glb`,
    scale: [0.5, 0.5, 0.5],
    positionOffset: [0, 0.3, 0],
    rotationOffset: [0, 0, 0],
    anchor: 'head',
    procedural: {
      shape: 'torus',
      modifiers: ['spikes', 'glow', 'orbit'],
      anchorOffset: [0, 0.4, 0],
      scale: [1, 1, 1]
    }
  },
  'wings': {
    id: 'wings',
    type: 'wings',
    path: `${BASE_URL}/wings.glb`,
    scale: [2, 2, 2],
    positionOffset: [0, 0, -0.2],
    rotationOffset: [0, 0, 0],
    anchor: 'back',
    procedural: {
      shape: 'plane',
      modifiers: ['glow', 'animate'],
      anchorOffset: [0, 0, -0.1],
      scale: [1, 1, 1]
    }
  }
};
