'use client';

/**
 * @fileOverview Asset Resolution Orchestrator.
 * Implements the 3-Layer logic: Local -> HF Hub -> Procedural.
 * Enhanced with Semantic Visual Inference for procedural fallbacks.
 */

import { LOCAL_REGISTRY } from './registry';
import { hfLoader } from './hfLoader';
import { ProceduralFallback } from '../types';

export interface ResolutionResult {
  url: string | null;
  procedural: ProceduralFallback;
  type: 'local' | 'remote' | 'procedural';
}

const SEMANTIC_BLUEPRINTS: Record<string, ProceduralFallback> = {
  crown: {
    shape: 'torus',
    modifiers: ['spikes', 'glow', 'orbit'],
    anchorOffset: [0, 0.4, 0],
    scale: [1, 1, 1]
  },
  wings: {
    shape: 'plane',
    modifiers: ['glow', 'animate'],
    anchorOffset: [0, 0, -0.1],
    scale: [1, 1, 1]
  },
  cigarette: {
    shape: 'cigarette',
    modifiers: ['glow', 'smoke'],
    anchorOffset: [0, 0, 0],
    scale: [0.3, 0.3, 0.3]
  },
  smoke: {
    shape: 'custom',
    modifiers: ['smoke', 'glow'],
    anchorOffset: [0, 0, 0],
    scale: [1, 1, 1]
  },
  portal: {
    shape: 'torus',
    modifiers: ['glow', 'rotation'],
    anchorOffset: [0, 0, 0],
    scale: [1.5, 1.5, 1]
  },
  sword: {
    shape: 'cylinder',
    modifiers: ['glow', 'rotation'],
    anchorOffset: [0, 0, 0],
    scale: [0.5, 0.5, 1.2]
  },
  shield: {
    shape: 'torus',
    modifiers: ['glow'],
    anchorOffset: [0, 0, 0],
    scale: [0.8, 0.8, 0.2]
  },
  metal: {
    shape: 'box',
    modifiers: ['glow', 'rotation'],
    anchorOffset: [0, 0, 0],
    scale: [0.5, 0.5, 0.5]
  },
  glass: {
    shape: 'box',
    modifiers: ['glow'],
    anchorOffset: [0, 0, 0],
    scale: [0.5, 0.5, 0.5]
  },
  default: {
    shape: 'box',
    modifiers: ['glow', 'rotation', 'orbit'],
    anchorOffset: [0, 0, 0],
    scale: [0.5, 0.5, 0.5]
  }
};

/**
 * Synchronous Semantic Blueprint Lookup.
 * Essential for Layer 3 "Instant Visibility" guarantee.
 */
export function getBlueprint(query: string = ''): ProceduralFallback {
  const q = query.toLowerCase().trim();
  if (q.includes('crown') || q.includes('king') || q.includes('tiara')) return SEMANTIC_BLUEPRINTS.crown;
  if (q.includes('wing') || q.includes('angel') || q.includes('bird')) return SEMANTIC_BLUEPRINTS.wings;
  if (q.includes('cigarette') || q.includes('cigar') || q.includes('smoke')) return SEMANTIC_BLUEPRINTS.cigarette;
  if (q.includes('smoke') || q.includes('cloud') || q.includes('fog')) return SEMANTIC_BLUEPRINTS.smoke;
  if (q.includes('portal') || q.includes('gate') || q.includes('ring')) return SEMANTIC_BLUEPRINTS.portal;
  if (q.includes('sword') || q.includes('blade') || q.includes('weapon')) return SEMANTIC_BLUEPRINTS.sword;
  if (q.includes('shield') || q.includes('protect')) return SEMANTIC_BLUEPRINTS.shield;
  if (q.includes('metal') || q.includes('iron') || q.includes('steel')) return SEMANTIC_BLUEPRINTS.metal;
  if (q.includes('glass') || q.includes('diamond') || q.includes('crystal')) return SEMANTIC_BLUEPRINTS.glass;
  return SEMANTIC_BLUEPRINTS.default;
}

/**
 * Asynchronous Asset Resolution.
 * Attempts high-fidelity assets before confirming procedural fallback.
 */
export async function resolveAsset(name: string): Promise<ResolutionResult> {
  const query = name.toLowerCase().trim();
  const blueprint = getBlueprint(query);

  // LAYER 1: LOCAL REGISTRY
  const local = LOCAL_REGISTRY[query];
  if (local && local.path) {
    return {
      url: local.path,
      procedural: local.procedural || blueprint,
      type: 'local'
    };
  }

  // LAYER 2: HUGGINGFACE HUB
  try {
    const hfUrl = await hfLoader.search(query);
    if (hfUrl) {
      return {
        url: hfUrl,
        procedural: blueprint,
        type: 'remote'
      };
    }
  } catch (err) {
    console.warn(`[AssetResolver] HF Search failed for ${query}, falling back to Layer 3.`);
  }

  // LAYER 3: PROCEDURAL FALLBACK (Deterministic)
  return {
    url: null,
    procedural: blueprint,
    type: 'procedural'
  };
}
