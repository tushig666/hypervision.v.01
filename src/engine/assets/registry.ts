/**
 * @fileOverview Centralized Asset Registry for 3D Models and VFX.
 * Defines metadata, anchor offsets, and paths for all support effects.
 */

export interface AssetMetadata {
  id: string;
  type: 'weapon' | 'armor' | 'wings' | 'accessory' | 'environment';
  path: string;
  scale: [number, number, number];
  positionOffset: [number, number, number];
  rotationOffset: [number, number, number]; // Euler in radians
  anchor: 'hand' | 'wrist' | 'back' | 'head' | 'body' | 'shoulders' | 'chest';
}

export const ASSET_REGISTRY: Record<string, AssetMetadata> = {
  'sword': {
    id: 'sword',
    type: 'weapon',
    path: 'https://vazxmixjsiawhamofees.supabase.co/storage/v1/object/public/models/sword/model.gltf',
    scale: [1.2, 1.2, 1.2],
    positionOffset: [0, 0, 0],
    rotationOffset: [Math.PI / 2, 0, -Math.PI / 2],
    anchor: 'hand'
  },
  'shield': {
    id: 'shield',
    type: 'accessory',
    path: 'https://vazxmixjsiawhamofees.supabase.co/storage/v1/object/public/models/shield/model.gltf',
    scale: [0.8, 0.8, 0.8],
    positionOffset: [0, 0, 0.2],
    rotationOffset: [0, Math.PI, 0],
    anchor: 'wrist'
  },
  'crown': {
    id: 'crown',
    type: 'accessory',
    path: 'https://vazxmixjsiawhamofees.supabase.co/storage/v1/object/public/models/crown/model.gltf',
    scale: [0.5, 0.5, 0.5],
    positionOffset: [0, 0.3, 0],
    rotationOffset: [0, 0, 0],
    anchor: 'head'
  },
  'wings': {
    id: 'wings',
    type: 'wings',
    path: 'https://vazxmixjsiawhamofees.supabase.co/storage/v1/object/public/models/wings/model.gltf',
    scale: [2.0, 2.0, 2.0],
    positionOffset: [0, 0, -0.2],
    rotationOffset: [0, 0, 0],
    anchor: 'back'
  }
};

/**
 * Resolves a prompt keyword to a registry asset.
 * Logic is fuzzy-mapped to handle AI-suggested variations.
 */
export function resolveAsset(assetKey: string): AssetMetadata | null {
  const key = assetKey.toLowerCase();
  
  // Direct match
  if (ASSET_REGISTRY[key]) return ASSET_REGISTRY[key];
  
  // Fuzzy variations
  if (key.includes('sword') || key.includes('blade') || key.includes('saber')) return ASSET_REGISTRY.sword;
  if (key.includes('shield') || key.includes('buckler')) return ASSET_REGISTRY.shield;
  if (key.includes('crown') || key.includes('tiara') || key.includes('helmet')) return ASSET_REGISTRY.crown;
  if (key.includes('wings') || key.includes('angel')) return ASSET_REGISTRY.wings;
  
  return null;
}
