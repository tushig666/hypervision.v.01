'use client';

/**
 * @fileOverview Asset Resolution Orchestrator.
 * Implements the 3-Layer logic: Local -> HF Hub -> Procedural.
 */

import { LOCAL_REGISTRY } from './registry';
import { hfLoader } from './hfLoader';
import { AssetMetadataExtended } from './registry';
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
    shape: 'cylinder',
    modifiers: ['glow'],
    anchorOffset: [0, 0, 0],
    scale: [1, 1, 1]
  },
  portal: {
    shape: 'torus',
    modifiers: ['glow', 'rotation'],
    anchorOffset: [0, 0, 0],
    scale: [1.5, 1.5, 1]
  },
  default: {
    shape: 'custom',
    modifiers: ['glow', 'rotation'],
    anchorOffset: [0, 0, 0],
    scale: [1, 1, 1]
  }
};

export async function resolveAsset(name: string): Promise<ResolutionResult> {
  const query = name.toLowerCase().trim();

  // LAYER 1: LOCAL REGISTRY
  const local = LOCAL_REGISTRY[query];
  if (local && local.path) {
    return {
      url: local.path,
      procedural: local.procedural || SEMANTIC_BLUEPRINTS.default,
      type: 'local'
    };
  }

  // LAYER 2: HUGGINGFACE HUB
  const hfUrl = await hfLoader.search(query);
  if (hfUrl) {
    return {
      url: hfUrl,
      procedural: SEMANTIC_BLUEPRINTS[query] || SEMANTIC_BLUEPRINTS.default,
      type: 'remote'
    };
  }

  // LAYER 3: PROCEDURAL FALLBACK
  const blueprint = SEMANTIC_BLUEPRINTS[query] || SEMANTIC_BLUEPRINTS.default;
  return {
    url: null,
    procedural: blueprint,
    type: 'procedural'
  };
}
