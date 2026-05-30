
'use client';

/**
 * @fileOverview Semantic Spatial Anchor Resolver.
 * Converts semantic labels (head, hand, body) into stabilized 3D coordinates.
 * Coordinates match the Viewport scaling logic (FOV 50, Dist 5).
 */

import * as THREE from 'three';
import { TrackingAnchor } from '../types';

// Deterministic World-Space Fallbacks (meters)
const FALLBACK_POSITIONS: Record<string, THREE.Vector3> = {
  head: new THREE.Vector3(0, 1.4, 0),
  hand: new THREE.Vector3(0.5, 1.0, 0),
  left_hand: new THREE.Vector3(-0.8, 0.8, 0),
  right_hand: new THREE.Vector3(0.8, 0.8, 0),
  back: new THREE.Vector3(0, 0.8, -0.2),
  body: new THREE.Vector3(0, 1.0, 0),
  world: new THREE.Vector3(0, 0, 0),
};

/**
 * Resolves a semantic anchor name to a 3D coordinate.
 * Priority: High-confidence tracking data > Fallback.
 */
export function resolveAnchor(
  anchorName: string, 
  trackingData?: TrackingAnchor
): THREE.Vector3 {
  const name = anchorName.toLowerCase();

  // Active Tracking Logic
  if (trackingData && trackingData.confidence > 0.4) {
    return new THREE.Vector3(trackingData.x, trackingData.y, trackingData.z);
  }
  
  // Deterministic Fallback
  return FALLBACK_POSITIONS[name] || FALLBACK_POSITIONS.world;
}
