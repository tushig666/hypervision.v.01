
export type EffectType = 'weapon' | 'armor' | 'wings' | 'particles' | 'shield' | 'aura' | 'portal' | 'ui' | 'other' | 'debug_cube';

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
    y: number;
  };
  mask?: {
    points: { x: number; y: number }[];
    area: number;
    categoryIndex: number;
  };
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
  };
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
  performance: {
    fps: number;
    latency: number;
    tracking: number;
  };
}
