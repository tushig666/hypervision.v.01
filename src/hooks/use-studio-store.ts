
'use client';

import { useState, useCallback, useMemo, useEffect } from 'react';
import { StudioState, VFXEffect, MediaSource, TrackingAnchor, DetectedObject, SceneGraph } from '@/engine/types';
import { useFirestore, useUser } from '@/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useDoc } from '@/firebase/firestore/use-doc';
import { toast } from '@/hooks/use-toast';
import mitt from 'mitt';

// 1. GLOBAL SINGLETON STATE
type StoreEvents = { update: any };
const emitter = mitt<StoreEvents>();

let globalState: StudioState = {
  isRecording: false,
  isLoading: false,
  debugMode: false,
  activeEffects: [],
  mediaSource: null,
  videoUrl: null,
  anchors: {},
  detections: [],
  depthMap: null,
  sceneGraph: {
    surfaces: [],
    anchors: {},
    objects: [],
    lastUpdate: Date.now()
  },
  performance: {
    fps: 0,
    latency: 0,
    tracking: 0,
  }
};

let globalLogs: { id: string; message: string; type: 'info' | 'warn' | 'error' | 'ai'; timestamp: number }[] = [];

// Helper to update global state and notify all hook instances
const updateGlobal = (next: Partial<StudioState>) => {
  globalState = { ...globalState, ...next };
  emitter.emit('update', { state: globalState, logs: globalLogs });
};

const updateLogs = (nextLogs: typeof globalLogs) => {
  globalLogs = nextLogs;
  emitter.emit('update', { state: globalState, logs: globalLogs });
};

export function useStudioStore() {
  const db = useFirestore();
  const { user } = useUser();
  const currentProjectId = "default-project";
  
  // 2. LOCAL BINDING TO SINGLETON
  const [localState, setLocalState] = useState({ state: globalState, logs: globalLogs });

  useEffect(() => {
    emitter.on('update', setLocalState);
    return () => emitter.off('update', setLocalState);
  }, []);

  // 3. FIRESTORE PERSISTENCE
  const projectRef = useMemo(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid, 'projects', currentProjectId);
  }, [db, user]);

  const { data: projectData } = useDoc(projectRef);

  // Sync initial load from Firestore
  useEffect(() => {
    if (projectData?.effects && globalState.activeEffects.length === 0) {
      updateGlobal({ activeEffects: projectData.effects });
    }
  }, [projectData]);

  const addLog = useCallback((message: string, type: 'info' | 'warn' | 'error' | 'ai' = 'info') => {
    const nextLogs = [{ id: Math.random().toString(36), message, type, timestamp: Date.now() }, ...globalLogs].slice(0, 50);
    updateLogs(nextLogs);
  }, []);

  const saveToFirestore = useCallback((effects: VFXEffect[]) => {
    if (!projectRef || !user) return;
    const data = {
      effects,
      updatedAt: serverTimestamp(),
      userId: user.uid,
    };
    setDoc(projectRef, data, { merge: true }).catch(() => {});
  }, [user, projectRef]);

  // 4. ATOMIC MUTATIONS
  const addEffect = useCallback((effect: VFXEffect) => {
    const nextEffects = [...globalState.activeEffects, effect];
    updateGlobal({ activeEffects: nextEffects });
    saveToFirestore(nextEffects);
    addLog(`Effect injected: ${effect.name}`, 'ai');
    toast({ title: "Effect Added", description: `"${effect.name}" is now tracking ${effect.anchor}.` });
  }, [addLog, saveToFirestore]);

  const removeEffect = useCallback((id: string) => {
    const nextEffects = globalState.activeEffects.filter((e) => e.id !== id);
    updateGlobal({ activeEffects: nextEffects });
    saveToFirestore(nextEffects);
  }, [saveToFirestore]);

  const updateEffectParams = useCallback((id: string, params: Partial<VFXEffect['params']>) => {
    const nextEffects = globalState.activeEffects.map((e) => e.id === id ? { ...e, params: { ...e.params, ...params } } : e);
    updateGlobal({ activeEffects: nextEffects });
    saveToFirestore(nextEffects);
  }, [saveToFirestore]);

  const setMediaSource = useCallback((source: MediaSource, url: string | null = null) => {
    updateGlobal({ 
      mediaSource: source, 
      videoUrl: url,
      anchors: source === null ? {} : globalState.anchors,
      detections: source === null ? [] : globalState.detections,
      sceneGraph: source === null ? { surfaces: [], anchors: {}, objects: [], lastUpdate: Date.now() } : globalState.sceneGraph
    });
  }, []);

  const updatePerformance = useCallback((perf: Partial<StudioState['performance']>) => {
    updateGlobal({ performance: { ...globalState.performance, ...perf } });
  }, []);

  const updateSceneGraph = useCallback((update: Partial<SceneGraph>) => {
    updateGlobal({ sceneGraph: { ...globalState.sceneGraph, ...update, lastUpdate: Date.now() } });
  }, []);

  const setAnchors = useCallback((anchors: Record<string, TrackingAnchor>) => {
    updateGlobal({ anchors });
  }, []);

  const setDetections = useCallback((detections: DetectedObject[]) => {
    updateGlobal({ detections });
  }, []);

  return {
    state: localState.state,
    logs: localState.logs,
    addEffect,
    removeEffect,
    updateEffectParams,
    setMediaSource,
    setAnchors,
    setDetections,
    updateSceneGraph,
    updatePerformance,
    addLog,
    setDebugMode: (debug: boolean) => updateGlobal({ debugMode: debug }),
    setIsRecording: (rec: boolean) => updateGlobal({ isRecording: rec }),
  };
}
