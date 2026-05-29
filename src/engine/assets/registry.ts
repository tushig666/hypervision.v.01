
/**
 * @fileOverview Production-Grade Asset Registry.
 * Uses Single-File Binary GLTF (.glb) assets to prevent CORS/Fetch failures.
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

// Verified Production Mirror (Binary GLB)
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

export function resolveAsset(assetKey: string): AssetMetadata | null {
  const key = assetKey.toLowerCase();
  if (ASSET_REGISTRY[key]) return ASSET_REGISTRY[key];
  if (key.includes('sword') || key.includes('blade')) return ASSET_REGISTRY.sword;
  if (key.includes('shield')) return ASSET_REGISTRY.shield;
  if (key.includes('crown')) return ASSET_REGISTRY.crown;
  if (key.includes('wings')) return ASSET_REGISTRY.wings;
  return null;
}
