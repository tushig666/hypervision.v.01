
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
  anchor: 'hand' | 'wrist' | 'back' | 'head' | 'body';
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
  }
};

/**
 * Resolves a prompt keyword to a registry asset.
 * In a future phase, this would be handled by Gemini, 
 * but for Phase 3 we use a direct mapping.
 */
export function resolveAsset(effectName: string): AssetMetadata | null {
  const name = effectName.toLowerCase();
  if (name.includes('sword') || name.includes('blade')) return ASSET_REGISTRY.sword;
  if (name.includes('shield')) return ASSET_REGISTRY.shield;
  if (name.includes('crown')) return ASSET_REGISTRY.crown;
  return null;
}
