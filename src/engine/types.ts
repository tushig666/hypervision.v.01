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
  activeEffects: VFXEffect[];
  mediaSource: MediaSource;
  videoUrl: string | null;
  performance: {
    fps: number;
    latency: number;
    tracking: number;
  };
}
