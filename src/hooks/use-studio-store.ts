
'use client';

import { useState, useCallback, useMemo } from 'react';
import { StudioState, VFXEffect } from '@/engine/types';
import { useFirestore, useUser } from '@/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { useDoc } from '@/firebase/firestore/use-doc';

export function useStudioStore() {
  const db = useFirestore();
  const { user } = useUser();
  const currentProjectId = "default-project";
  
  const [engineState, setEngineState] = useState({
    isRecording: false,
    isModelLoading: true,
    fps: 0,
    latency: 0,
    trackingConfidence: 0,
  });

  const [logs, setLogs] = useState<{ id: string; message: string; type: 'info' | 'warn' | 'error' | 'ai' }[]>([]);

  const projectRef = useMemo(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid, 'projects', currentProjectId);
  }, [db, user, currentProjectId]);

  const { data: projectData } = useDoc(projectRef);

  const activeEffects = projectData?.effects || [];

  const addLog = useCallback((message: string, type: 'info' | 'warn' | 'error' | 'ai' = 'info') => {
    setLogs((prev) => [{ id: Math.random().toString(36), message, type }, ...prev].slice(0, 50));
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
    addLog(`Effect injected: ${effect.name}`, 'ai');
  }, [activeEffects, addLog, saveToFirestore]);

  const removeEffect = useCallback((id: string) => {
    const updatedEffects = activeEffects.filter((e: VFXEffect) => e.id !== id);
    saveToFirestore(updatedEffects);
  }, [activeEffects, saveToFirestore]);

  const updateTelemetry = useCallback((fps: number, latency: number, confidence: number) => {
    setEngineState((prev) => ({ ...prev, fps, latency, trackingConfidence: confidence }));
  }, []);

  const setModelLoading = useCallback((loading: boolean) => {
    setEngineState((prev) => ({ ...prev, isModelLoading: loading }));
  }, []);

  return {
    state: { ...engineState, activeEffects },
    logs,
    user,
    addEffect,
    removeEffect,
    updateTelemetry,
    setModelLoading,
    addLog,
  };
}
