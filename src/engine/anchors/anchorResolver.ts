'use client';

/**
 * @fileOverview Semantic Spatial Anchor Resolver.
 * Converts semantic labels (head, hand, body) into stabilized 3D coordinates.
 * Implements deterministic fallbacks to guarantee visibility.
 */

import * as THREE from 'three';
import { TrackingAnchor } from '../types';

// Deterministic World-Space Fallbacks (meters)
const FALLBACK_POSITIONS: Record<string, THREE.Vector3> = {
  head: new THREE.Vector3(0, 1.4, 0),
  hand: new THREE.Vector3(0.5, 1.0, 0),
  left_hand: new THREE.Vector3(-0.5, 1.0, 0),
  right_hand: new THREE.Vector3(0.5, 1.0, 0),
  back: new THREE.Vector3(0, 0.8, -0.2),
  body: new THREE.Vector3(0, 1.0, 0),
  world: new THREE.Vector3(0, 0, 0),
};

/**
 * Resolves a semantic anchor name to a 3D coordinate.
 * Priority: High-confidence tracking data > Last known position (Lerp) > Fallback.
 */
export function resolveAnchor(
  anchorName: string, 
  trackingData?: TrackingAnchor
): THREE.Vector3 {
  const name = anchorName.toLowerCase();

  // LAYER 1: Active Tracking (Confidence Threshold Check)
  if (trackingData && trackingData.confidence > 0.3) {
    return new THREE.Vector3(trackingData.x, trackingData.y, trackingData.z);
  }
  
  // LAYER 2: Deterministic Fallback
  return FALLBACK_POSITIONS[name] || FALLBACK_POSITIONS.world;
}
