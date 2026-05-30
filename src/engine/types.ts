export type EffectType = 'weapon' | 'armor' | 'wings' | 'particles' | 'shield' | 'aura' | 'portal' | 'ui' | 'hologram' | 'fire' | 'other' | 'debug_cube';

export interface TrackingAnchor {
  x: number;
  y: number;
  z: number;
  rotation?: {
    x: number;
    y: number;
    z: number;
    w: number;
  };
  confidence: number;
  lastUpdate: number;
  handedness?: 'Left' | 'Right';
  type: string;
}

export interface DetectedObject {
  id: string;
  label: string;
  confidence: number;
  box: {
    originX: number;
    originY: number;
    width: number;
    height: number;
  };
  center: {
    x: number;
  };
}

export interface SpatialSurface {
  id: string;
  type: 'floor' | 'wall' | 'desk' | 'ceiling' | 'unknown';
  confidence: number;
  bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  };
  center: { x: number; y: number; z: number };
  normal: { x: number; y: number; z: number };
  area: number;
}

export interface SceneGraph {
  surfaces: SpatialSurface[];
  anchors: Record<string, TrackingAnchor>;
  objects: DetectedObject[];
  lastUpdate: number;
}

export interface ProceduralFallback {
  shape: 'torus' | 'cylinder' | 'plane' | 'box' | 'custom' | 'cigarette';
  modifiers: ('spikes' | 'glow' | 'rotation' | 'orbit' | 'animate' | 'smoke')[];
  anchorOffset: [number, number, number];
  scale: [number, number, number];
  baseScale: number; // Added for Smart Scaling
}

export interface VFXEffect {
  id: string;
  name: string;
  type: EffectType;
  anchor: string;
  material: string[];
  animation: string[];
  active: boolean;
  params: {
    intensity: number;
    glow: number;
    color: string;
    particleBehavior?: string[];
    scale?: number;
    roughness?: number;
    metalness?: number;
    opacity?: number;
  };
  procedural?: ProceduralFallback;
}

export type MediaSource = 'camera' | 'file' | null;

export interface StudioState {
  isRecording: boolean;
  isLoading: boolean;
  debugMode: boolean;
  activeEffects: VFXEffect[];
  mediaSource: MediaSource;
  videoUrl: string | null;
  anchors: Record<string, TrackingAnchor>;
  detections: DetectedObject[];
  depthMap: Float32Array | null;
  sceneGraph: SceneGraph;
  performance: {
    fps: number;
    latency: number;
    tracking: number;
  };
}
