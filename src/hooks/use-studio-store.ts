
'use client';

import { useState, useCallback, useMemo, useEffect } from 'react';
import { StudioState, VFXEffect, MediaSource, TrackingAnchor, DetectedObject, SceneGraph, SpatialSurface } from '@/engine/types';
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
  
  // 1. ENGINE & TRACKING STATE (LOCAL ONLY)
  const [engineState, setEngineState] = useState<Omit<StudioState, 'activeEffects' | 'anchors' | 'detections' | 'depthMap' | 'sceneGraph'>>({
    isRecording: false,
    isLoading: false,
    debugMode: false,
    mediaSource: null,
    videoUrl: null,
    performance: {
      fps: 0,
      latency: 0,
      tracking: 0,
    }
  });

  const [anchors, setAnchors] = useState<Record<string, TrackingAnchor>>({});
  const [detections, setDetections] = useState<DetectedObject[]>([]);
  const [depthMap, setDepthMap] = useState<Float32Array | null>(null);
  const [sceneGraph, setSceneGraph] = useState<SceneGraph>({
    surfaces: [],
    anchors: {},
    objects: [],
    lastUpdate: Date.now()
  });
  const [logs, setLogs] = useState<{ id: string; message: string; type: 'info' | 'warn' | 'error' | 'ai'; timestamp: number }[]>([]);

  // 2. VFX STATE (LOCAL SOURCE OF TRUTH)
  const [activeEffects, setActiveEffects] = useState<VFXEffect[]>([]);

  // 3. FIRESTORE PERSISTENCE LAYER
  const projectRef = useMemo(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid, 'projects', currentProjectId);
  }, [db, user]);

  const { data: projectData } = useDoc(projectRef);

  // Sync initial load from Firestore
  useEffect(() => {
    if (projectData?.effects && activeEffects.length === 0) {
      setActiveEffects(projectData.effects);
    }
  }, [projectData]);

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
        // Silent fail for persistence to keep UI smooth
      });
  }, [user, projectRef]);

  // 4. ATOMIC MUTATIONS (OPTIMISTIC)
  const addEffect = useCallback((effect: VFXEffect) => {
    setActiveEffects((prev) => {
      const next = [...prev, effect];
      saveToFirestore(next);
      return next;
    });
    addLog(`Effect injected: ${effect.name}`, 'ai');
    toast({ title: "Effect Added", description: `"${effect.name}" is now tracking ${effect.anchor}.` });
  }, [addLog, saveToFirestore]);

  const removeEffect = useCallback((id: string) => {
    setActiveEffects((prev) => {
      const next = prev.filter((e) => e.id !== id);
      saveToFirestore(next);
      return next;
    });
  }, [saveToFirestore]);

  const updateEffectParams = useCallback((id: string, params: Partial<VFXEffect['params']>) => {
    setActiveEffects((prev) => {
      const next = prev.map((e) => e.id === id ? { ...e, params: { ...e.params, ...params } } : e);
      saveToFirestore(next);
      return next;
    });
  }, [saveToFirestore]);

  const setMediaSource = useCallback((source: MediaSource, url: string | null = null) => {
    setEngineState(prev => ({ ...prev, mediaSource: source, videoUrl: url }));
    if (source === null) {
      setAnchors({});
      setDetections([]);
      setDepthMap(null);
      setSceneGraph({ surfaces: [], anchors: {}, objects: [], lastUpdate: Date.now() });
    }
  }, []);

  const updatePerformance = useCallback((perf: Partial<StudioState['performance']>) => {
    setEngineState(prev => ({ ...prev, performance: { ...prev.performance, ...perf } }));
  }, []);

  const updateSceneGraph = useCallback((update: Partial<SceneGraph>) => {
    setSceneGraph(prev => ({ ...prev, ...update, lastUpdate: Date.now() }));
  }, []);

  return {
    state: { ...engineState, activeEffects, anchors, detections, depthMap, sceneGraph },
    logs,
    addEffect,
    removeEffect,
    updateEffectParams,
    setMediaSource,
    setAnchors,
    setDetections,
    setDepthMap,
    updateSceneGraph,
    updatePerformance,
    addLog,
    setDebugMode: (debug: boolean) => setEngineState(p => ({ ...p, debugMode: debug })),
    setIsRecording: (rec: boolean) => setEngineState(p => ({ ...p, isRecording: rec })),
  };
}
