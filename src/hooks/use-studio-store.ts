'use client';

import { useState, useCallback, useMemo, useEffect } from 'react';
import { StudioState, VFXEffect, MediaSource, TrackingAnchor } from '@/engine/types';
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
    isLoading: false,
    debugMode: false,
    mediaSource: null,
    videoUrl: null,
    anchors: {},
    performance: {
      fps: 60,
      latency: 12,
      tracking: 0.98,
    }
  });

  const [logs, setLogs] = useState<{ id: string; message: string; type: 'info' | 'warn' | 'error' | 'ai'; timestamp: number }[]>([]);

  // PERSISTENCE LOGIC
  const projectRef = useMemo(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid, 'projects', currentProjectId);
  }, [db, user]);

  const { data: projectData } = useDoc(projectRef);
  const activeEffects = useMemo(() => projectData?.effects || [], [projectData]);

  // TRACKING SIMULATOR ENGINE (Until MediaPipe is fully wired)
  useEffect(() => {
    const interval = setInterval(() => {
      setEngineState(prev => {
        const t = Date.now() / 1000;
        const newAnchors: Record<string, TrackingAnchor> = {
          hand: { 
            x: Math.sin(t) * 1.5, 
            y: Math.cos(t * 0.5) * 0.8, 
            z: 0.5 + Math.sin(t * 2) * 0.2, 
            confidence: 0.95, 
            lastUpdate: Date.now() 
          },
          head: { x: 0, y: 1.5, z: 0, confidence: 0.99, lastUpdate: Date.now() },
          body: { x: 0, y: 0, z: -0.5, confidence: 0.99, lastUpdate: Date.now() },
          back: { x: 0, y: 0.2, z: -1.2, confidence: 0.90, lastUpdate: Date.now() },
          wrist: { 
            x: Math.sin(t) * 1.6, 
            y: Math.cos(t * 0.5) * 0.7, 
            z: 0.6, 
            confidence: 0.92, 
            lastUpdate: Date.now() 
          }
        };
        return { ...prev, anchors: newAnchors };
      });
    }, 16);
    return () => clearInterval(interval);
  }, []);

  const addLog = useCallback((message: string, type: 'info' | 'warn' | 'error' | 'ai' = 'info') => {
    setLogs((prev) => [{ id: Math.random().toString(36), message, type, timestamp: Date.now() }, ...prev].slice(0, 50));
  }, []);

  const saveToFirestore = useCallback((effects: VFXEffect[]) => {
    if (!projectRef || !user) return;
    const data = {
      effects,
      updatedAt: serverTimestamp(),
      userId: user.uid,
    };
    setDoc(projectRef, data, { merge: true })
      .catch(() => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: projectRef.path,
          operation: 'write',
          requestResourceData: data,
        }));
      });
  }, [user, projectRef]);

  const addEffect = useCallback((effect: VFXEffect) => {
    const updatedEffects = [...activeEffects, effect];
    saveToFirestore(updatedEffects);
    addLog(`Neural injection successful: ${effect.name}`, 'ai');
    toast({ title: "Effect Deployed", description: `${effect.name} is now anchored to ${effect.anchor}.` });
  }, [activeEffects, addLog, saveToFirestore]);

  const removeEffect = useCallback((id: string) => {
    const updatedEffects = activeEffects.filter((e: VFXEffect) => e.id !== id);
    saveToFirestore(updatedEffects);
  }, [activeEffects, saveToFirestore]);

  const updateEffectParams = useCallback((id: string, params: Partial<VFXEffect['params']>) => {
    const updatedEffects = activeEffects.map((e: VFXEffect) => 
      e.id === id ? { ...e, params: { ...e.params, ...params } } : e
    );
    saveToFirestore(updatedEffects);
  }, [activeEffects, saveToFirestore]);

  const setMediaSource = useCallback((source: MediaSource, url: string | null = null) => {
    setEngineState(prev => ({ ...prev, mediaSource: source, videoUrl: url }));
    addLog(source === 'camera' ? "Neural sensor active" : "Video stream initialized", 'info');
  }, [addLog]);

  return {
    state: { ...engineState, activeEffects },
    logs,
    addEffect,
    removeEffect,
    updateEffectParams,
    setMediaSource,
    addLog,
    setDebugMode: (debug: boolean) => setEngineState(p => ({ ...p, debugMode: debug })),
    setIsRecording: (rec: boolean) => setEngineState(p => ({ ...p, isRecording: rec })),
  };
}
