
'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import { StudioState, VFXEffect, MediaSource, TrackingAnchor, DetectedObject, SceneGraph } from '@/engine/types';
import { useFirestore, useUser } from '@/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { toast } from '@/hooks/use-toast';
import mitt from 'mitt';

type StoreEvents = { update: { state: StudioState; logs: typeof globalLogs } };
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

const updateGlobal = (next: Partial<StudioState>) => {
  globalState = { ...globalState, ...next };
  emitter.emit('update', { state: globalState, logs: globalLogs });
};

const updateLogs = (nextLogs: typeof globalLogs) => {
  globalLogs = nextLogs;
  emitter.emit('update', { state: globalState, logs: globalLogs });
};

export function useStudioStore<T = any>(selector?: (state: StudioState, logs: typeof globalLogs) => T): T | { state: StudioState; logs: typeof globalLogs } {
  const [selectedState, setSelectedState] = useState(() => 
    selector ? selector(globalState, globalLogs) : { state: globalState, logs: globalLogs }
  );

  useEffect(() => {
    const handler = ({ state, logs }: { state: StudioState; logs: typeof globalLogs }) => {
      if (selector) {
        const nextSelected = selector(state, logs);
        if (JSON.stringify(nextSelected) !== JSON.stringify(selectedState)) {
          setSelectedState(nextSelected);
        }
      } else {
        setSelectedState({ state, logs } as any);
      }
    };
    emitter.on('update', handler);
    return () => emitter.off('update', handler);
  }, [selector, selectedState]);

  return selectedState;
}

export function useStudioActions() {
  const db = useFirestore();
  const { user } = useUser();
  const currentProjectId = "default-project";

  const projectRef = useMemo(() => 
    doc(db, 'users', user?.uid || 'anonymous', 'projects', currentProjectId),
    [db, user?.uid]
  );

  const addLog = useCallback((message: string, type: 'info' | 'warn' | 'error' | 'ai' = 'info') => {
    const nextLogs = [{ id: Math.random().toString(36), message, type, timestamp: Date.now() }, ...globalLogs].slice(0, 50);
    updateLogs(nextLogs);
  }, []);

  const saveToFirestore = useCallback((effects: VFXEffect[]) => {
    if (!user) return;
    const data = {
      effects,
      updatedAt: serverTimestamp(),
      userId: user.uid,
    };
    setDoc(projectRef, data, { merge: true }).catch(() => {});
  }, [user, projectRef]);

  const actions = useMemo(() => ({
    addEffect: (effect: VFXEffect) => {
      const nextEffects = [...globalState.activeEffects, effect];
      updateGlobal({ activeEffects: nextEffects });
      saveToFirestore(nextEffects);
      addLog(`Effect injected: ${effect.name}`, 'ai');
      toast({ title: "Effect Added", description: `"${effect.name}" is now tracking ${effect.anchor}.` });
    },

    removeEffect: (id: string) => {
      const nextEffects = globalState.activeEffects.filter((e) => e.id !== id);
      updateGlobal({ activeEffects: nextEffects });
      saveToFirestore(nextEffects);
    },

    updateEffectParams: (id: string, params: Partial<VFXEffect['params']>) => {
      const nextEffects = globalState.activeEffects.map((e) => e.id === id ? { ...e, params: { ...e.params, ...params } } : e);
      updateGlobal({ activeEffects: nextEffects });
      saveToFirestore(nextEffects);
    },

    setMediaSource: (source: MediaSource, url: string | null = null) => {
      updateGlobal({ 
        mediaSource: source, 
        videoUrl: url,
        anchors: {},
        detections: [],
        sceneGraph: { surfaces: [], anchors: {}, objects: [], lastUpdate: Date.now() }
      });
    },

    updatePerformance: (perf: Partial<StudioState['performance']>) => {
      updateGlobal({ performance: { ...globalState.performance, ...perf } });
    },

    updateSceneGraph: (update: Partial<SceneGraph>) => {
      updateGlobal({ sceneGraph: { ...globalState.sceneGraph, ...update, lastUpdate: Date.now() } });
    },

    setAnchors: (anchors: Record<string, TrackingAnchor>) => {
      updateGlobal({ anchors });
    },

    setDetections: (detections: DetectedObject[]) => {
      updateGlobal({ detections });
    },

    addLog,
    setDebugMode: (debug: boolean) => updateGlobal({ debugMode: debug }),
    setIsRecording: (rec: boolean) => updateGlobal({ isRecording: rec }),
  }), [addLog, saveToFirestore]);

  return actions;
}
