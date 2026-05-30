'use client';

/**
 * @fileOverview Asset Resolution Orchestrator.
 * Simplified for Deterministic Scaling Pipeline.
 */

import { LOCAL_REGISTRY } from './registry';
import { hfLoader } from './hfLoader';
import { ProceduralFallback } from '../types';

export interface ResolutionResult {
  url: string | null;
  procedural: ProceduralFallback;
  type: 'local' | 'remote' | 'procedural';
}

/**
 * SIMPLIFIED BLUEPRINTS
 * baseScale now represents the "Intrinsic Dimension" of the procedural shape.
 */
const PROCEDURAL_BLUEPRINTS: Record<string, ProceduralFallback> = {
  crown: {
    shape: 'torus',
    modifiers: ['spikes', 'glow', 'orbit'],
    anchorOffset: [0, 0.1, 0],
    scale: [1, 1, 1],
    baseScale: 0.6 
  },
  wings: {
    shape: 'plane',
    modifiers: ['glow', 'animate'],
    anchorOffset: [0, 0, -0.1],
    scale: [1, 1, 1],
    baseScale: 1.0 
  },
  cigarette: {
    shape: 'cigarette',
    modifiers: ['glow', 'smoke'],
    anchorOffset: [0, 0, 0],
    scale: [1, 1, 1],
    baseScale: 0.1 
  },
  smoke: {
    shape: 'custom',
    modifiers: ['smoke', 'glow'],
    anchorOffset: [0, 0, 0],
    scale: [1, 1, 1],
    baseScale: 0.5
  },
  portal: {
    shape: 'torus',
    modifiers: ['glow', 'rotation'],
    anchorOffset: [0, 0, 0],
    scale: [1, 1, 1],
    baseScale: 1.0
  },
  sword: {
    shape: 'cylinder',
    modifiers: ['glow', 'rotation'],
    anchorOffset: [0, 0, 0],
    scale: [1, 1, 1],
    baseScale: 0.8
  },
  shield: {
    shape: 'torus',
    modifiers: ['glow'],
    anchorOffset: [0, 0, 0],
    scale: [1, 1, 1],
    baseScale: 0.6
  },
  default: {
    shape: 'box',
    modifiers: ['glow', 'rotation', 'orbit'],
    anchorOffset: [0, 0, 0],
    scale: [1, 1, 1],
    baseScale: 0.5
  }
};

export function getBlueprint(query: string = ''): ProceduralFallback {
  const q = query.toLowerCase().trim();
  if (q.includes('crown') || q.includes('king') || q.includes('tiara')) return PROCEDURAL_BLUEPRINTS.crown;
  if (q.includes('wing') || q.includes('angel') || q.includes('bird')) return PROCEDURAL_BLUEPRINTS.wings;
  if (q.includes('cigarette') || q.includes('cigar') || q.includes('smoke')) return PROCEDURAL_BLUEPRINTS.cigarette;
  if (q.includes('smoke') || q.includes('cloud') || q.includes('fog')) return PROCEDURAL_BLUEPRINTS.smoke;
  if (q.includes('portal') || q.includes('gate') || q.includes('ring')) return PROCEDURAL_BLUEPRINTS.portal;
  if (q.includes('sword') || q.includes('blade') || q.includes('weapon')) return PROCEDURAL_BLUEPRINTS.sword;
  if (q.includes('shield') || q.includes('protect')) return PROCEDURAL_BLUEPRINTS.shield;
  return PROCEDURAL_BLUEPRINTS.default;
}

export async function resolveAsset(name: string): Promise<ResolutionResult> {
  const query = name.toLowerCase().trim();
  const blueprint = getBlueprint(query);

  const local = LOCAL_REGISTRY[query];
  if (local && local.path) {
    return {
      url: local.path,
      procedural: local.procedural || blueprint,
      type: 'local'
    };
  }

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
    console.warn(`[AssetResolver] HF Search failed for ${query}`);
  }

  return {
    url: null,
    procedural: blueprint,
    type: 'procedural'
  };
}
