import { useState, useCallback } from 'react';
import { StudioState, VFXEffect } from '@/engine/types';

export function useStudioStore() {
  const [state, setState] = useState<StudioState>({
    isRecording: false,
    isModelLoading: true,
    activeEffects: [],
    fps: 0,
    latency: 0,
    trackingConfidence: 0,
  });

  const [logs, setLogs] = useState<{ id: string; message: string; type: 'info' | 'warn' | 'error' | 'ai' }[]>([]);

  const addLog = useCallback((message: string, type: 'info' | 'warn' | 'error' | 'ai' = 'info') => {
    setLogs((prev) => [{ id: Math.random().toString(36), message, type }, ...prev].slice(0, 50));
  }, []);

  const addEffect = useCallback((effect: VFXEffect) => {
    setState((prev) => ({
      ...prev,
      activeEffects: [...prev.activeEffects, effect],
    }));
    addLog(`Effect injected: ${effect.name}`, 'ai');
  }, [addLog]);

  const removeEffect = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      activeEffects: prev.activeEffects.filter((e) => e.id !== id),
    }));
  }, []);

  const updateTelemetry = useCallback((fps: number, latency: number, confidence: number) => {
    setState((prev) => ({ ...prev, fps, latency, trackingConfidence: confidence }));
  }, []);

  const setModelLoading = useCallback((loading: boolean) => {
    setState((prev) => ({ ...prev, isModelLoading: loading }));
  }, []);

  return {
    state,
    logs,
    addEffect,
    removeEffect,
    updateTelemetry,
    setModelLoading,
    addLog,
  };
}
