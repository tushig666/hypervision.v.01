export type Landmark = {
  x: number;
  y: number;
  z: number;
  visibility?: number;
};

export type TrackingData = {
  hands: Landmark[][];
  pose: Landmark[];
  face: Landmark[];
  timestamp: number;
};

export type EffectType = 'weapon' | 'armor' | 'wings' | 'particles' | 'shield' | 'aura' | 'portal' | 'ui' | 'other';

export interface VFXEffect {
  id: string;
  name: string;
  type: EffectType;
  anchor: string;
  material: string[];
  animation: string[];
  active: boolean;
  params: {
    particleBehavior?: string[];
    lighting?: string[];
    intensity?: number;
    color?: string;
  };
}

export interface StudioState {
  isRecording: boolean;
  isModelLoading: boolean;
  activeEffects: VFXEffect[];
  fps: number;
  latency: number;
  trackingConfidence: number;
  engineStatus: 'booting' | 'ready' | 'error';
}