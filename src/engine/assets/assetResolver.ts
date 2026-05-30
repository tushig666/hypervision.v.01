'use client';

/**
 * @fileOverview Asset Resolution Orchestrator.
 * Implements Rebalanced Semantic Blueprints for Natural AR Perception.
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
 * REBALANCED SEMANTIC SCALE TABLE
 * Definitive scale multipliers for human-proportional AR.
 */
const SEMANTIC_BLUEPRINTS: Record<string, ProceduralFallback> = {
  crown: {
    shape: 'torus',
    modifiers: ['spikes', 'glow', 'orbit'],
    anchorOffset: [0, 0.35, 0],
    scale: [1, 1, 1],
    baseScale: 2.0 // Head-fit scale
  },
  wings: {
    shape: 'plane',
    modifiers: ['glow', 'animate'],
    anchorOffset: [0, 0, -0.15],
    scale: [1, 1, 1],
    baseScale: 3.0 // Large body extension
  },
  cigarette: {
    shape: 'cigarette',
    modifiers: ['glow', 'smoke'],
    anchorOffset: [0, 0, 0],
    scale: [1, 1, 1],
    baseScale: 0.8 // Visible handheld size
  },
  smoke: {
    shape: 'custom',
    modifiers: ['smoke', 'glow'],
    anchorOffset: [0, 0, 0],
    scale: [1, 1, 1],
    baseScale: 2.0
  },
  portal: {
    shape: 'torus',
    modifiers: ['glow', 'rotation'],
    anchorOffset: [0, 0, 0],
    scale: [1, 1, 1],
    baseScale: 2.0
  },
  sword: {
    shape: 'cylinder',
    modifiers: ['glow', 'rotation'],
    anchorOffset: [0, 0, 0],
    scale: [1, 1, 1],
    baseScale: 1.0
  },
  shield: {
    shape: 'torus',
    modifiers: ['glow'],
    anchorOffset: [0, 0, 0],
    scale: [1, 1, 1],
    baseScale: 1.0
  },
  default: {
    shape: 'box',
    modifiers: ['glow', 'rotation', 'orbit'],
    anchorOffset: [0, 0, 0],
    scale: [1, 1, 1],
    baseScale: 1.0
  }
};

export function getBlueprint(query: string = ''): ProceduralFallback {
  const q = query.toLowerCase().trim();
  if (q.includes('crown') || q.includes('king') || q.includes('tiara')) return SEMANTIC_BLUEPRINTS.crown;
  if (q.includes('wing') || q.includes('angel') || q.includes('bird')) return SEMANTIC_BLUEPRINTS.wings;
  if (q.includes('cigarette') || q.includes('cigar') || q.includes('smoke')) return SEMANTIC_BLUEPRINTS.cigarette;
  if (q.includes('smoke') || q.includes('cloud') || q.includes('fog')) return SEMANTIC_BLUEPRINTS.smoke;
  if (q.includes('portal') || q.includes('gate') || q.includes('ring')) return SEMANTIC_BLUEPRINTS.portal;
  if (q.includes('sword') || q.includes('blade') || q.includes('weapon')) return SEMANTIC_BLUEPRINTS.sword;
  if (q.includes('shield') || q.includes('protect')) return SEMANTIC_BLUEPRINTS.shield;
  return SEMANTIC_BLUEPRINTS.default;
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