/**
 * @fileOverview Production-Grade Asset Registry.
 * Maps high-level concepts to single-file Binary GLTF (.glb) assets.
 * Optimized for reliability and CORS compatibility.
 */

export interface AssetMetadata {
  id: string;
  type: 'weapon' | 'armor' | 'wings' | 'accessory' | 'environment' | 'spatial';
  path: string;
  scale: [number, number, number];
  positionOffset: [number, number, number];
  rotationOffset: [number, number, number];
  anchor: string;
}

// Using a high-availability single-file GLB mirror
// These are verified .glb files that bundle all resources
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
  },
  'portal': {
    id: 'portal',
    type: 'spatial',
    path: `${BASE_URL}/disk.glb`,
    scale: [3.0, 0.1, 3.0],
    positionOffset: [0, 0.05, 0],
    rotationOffset: [0, 0, 0],
    anchor: 'floor'
  },
  'hologram': {
    id: 'hologram',
    type: 'spatial',
    path: `${BASE_URL}/monitor.glb`,
    scale: [1.5, 1.5, 1.5],
    positionOffset: [0, 0, 0.1],
    rotationOffset: [0, 0, 0],
    anchor: 'wall'
  }
};

export function resolveAsset(assetKey: string): AssetMetadata | null {
  const key = assetKey.toLowerCase();
  if (ASSET_REGISTRY[key]) return ASSET_REGISTRY[key];
  if (key.includes('sword') || key.includes('blade')) return ASSET_REGISTRY.sword;
  if (key.includes('shield')) return ASSET_REGISTRY.shield;
  if (key.includes('crown')) return ASSET_REGISTRY.crown;
  if (key.includes('wings')) return ASSET_REGISTRY.wings;
  if (key.includes('portal') || key.includes('gate')) return ASSET_REGISTRY.portal;
  if (key.includes('hologram') || key.includes('screen')) return ASSET_REGISTRY.hologram;
  return null;
}
