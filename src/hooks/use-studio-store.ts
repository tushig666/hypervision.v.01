'use client';

import { useState, useCallback, useMemo, useEffect } from 'react';
import { StudioState, VFXEffect } from '@/engine/types';
import { useFirestore, useUser } from '@/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { useDoc } from '@/firebase/firestore/use-doc';
import { toast } from '@/hooks/use-toast';

export function useStudioStore() {
  const db = useFirestore();
  const { user } = useUser();
  const currentProjectId = "default-project";
  
  const [engineState, setEngineState] = useState<Omit<StudioState, 'activeEffects'>>({
    isRecording: false,
    isModelLoading: true,
    fps: 0,
    latency: 0,
    trackingConfidence: 0,
    engineStatus: 'booting',
  });

  const [logs, setLogs] = useState<{ id: string; message: string; type: 'info' | 'warn' | 'error' | 'ai'; timestamp: number }[]>([]);

  const projectRef = useMemo(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid, 'projects', currentProjectId);
  }, [db, user, currentProjectId]);

  const { data: projectData } = useDoc(projectRef);

  const activeEffects = useMemo(() => projectData?.effects || [], [projectData]);

  const addLog = useCallback((message: string, type: 'info' | 'warn' | 'error' | 'ai' = 'info') => {
    setLogs((prev) => [{ id: Math.random().toString(36), message, type, timestamp: Date.now() }, ...prev].slice(0, 100));
  }, []);

  const saveToFirestore = useCallback((effects: VFXEffect[]) => {
    if (!projectRef || !user) return;

    const data = {
      effects,
      updatedAt: serverTimestamp(),
      userId: user.uid,
      title: "My NovaLens Composition"
    };

    setDoc(projectRef, data, { merge: true })
      .catch(async () => {
        const permissionError = new FirestorePermissionError({
          path: projectRef.path,
          operation: 'write',
          requestResourceData: data,
        });
        errorEmitter.emit('permission-error', permissionError);
      });
  }, [user, projectRef]);

  const addEffect = useCallback((effect: VFXEffect) => {
    const updatedEffects = [...activeEffects, effect];
    saveToFirestore(updatedEffects);
    addLog(`Neural core injected: ${effect.name}`, 'ai');
    toast({
      title: "VFX Injected",
      description: `${effect.name} is now live in the scene.`,
    });
  }, [activeEffects, addLog, saveToFirestore]);

  const removeEffect = useCallback((id: string) => {
    const effectToRemove = activeEffects.find((e: VFXEffect) => e.id === id);
    const updatedEffects = activeEffects.filter((e: VFXEffect) => e.id !== id);
    saveToFirestore(updatedEffects);
    if (effectToRemove) addLog(`Terminated sequence: ${effectToRemove.name}`, 'info');
  }, [activeEffects, saveToFirestore, addLog]);

  const toggleEffectVisibility = useCallback((id: string) => {
    const updatedEffects = activeEffects.map((e: VFXEffect) => 
      e.id === id ? { ...e, active: !e.active } : e
    );
    saveToFirestore(updatedEffects);
  }, [activeEffects, saveToFirestore]);

  const updateTelemetry = useCallback((fps: number, latency: number, confidence: number) => {
    setEngineState((prev) => ({ ...prev, fps, latency, trackingConfidence: confidence }));
  }, []);

  const setIsRecording = useCallback((isRecording: boolean) => {
    setEngineState((prev) => ({ ...prev, isRecording }));
    addLog(isRecording ? "Capture pipeline started" : "Capture pipeline suspended", isRecording ? 'warn' : 'info');
  }, [addLog]);

  const setModelLoading = useCallback((loading: boolean) => {
    setEngineState((prev) => ({ 
      ...prev, 
      isModelLoading: loading, 
      engineStatus: loading ? 'booting' : 'ready' 
    }));
  }, []);

  return {
    state: { ...engineState, activeEffects },
    logs,
    user,
    addEffect,
    removeEffect,
    toggleEffectVisibility,
    setIsRecording,
    updateTelemetry,
    setModelLoading,
    addLog,
  };
}