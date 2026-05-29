
import { useState, useCallback, useEffect } from 'react';
import { StudioState, VFXEffect } from '@/engine/types';
import { db, auth } from '@/firebase/config';
import { doc, setDoc, onSnapshot, collection, query, where, serverTimestamp } from 'firebase/firestore';
import { onAuthStateChanged, type User } from 'firebase/auth';

export function useStudioStore() {
  const [user, setUser] = useState<User | null>(null);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>("default-project");
  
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

  // Listen for Auth changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) {
        addLog(`Authenticated as ${u.displayName || u.email}`, "info");
      }
    });
    return unsubscribe;
  }, [addLog]);

  // Load persistence from Firestore
  useEffect(() => {
    if (!user || !currentProjectId) return;

    const projectRef = doc(db, 'users', user.uid, 'projects', currentProjectId);
    const unsubscribe = onSnapshot(projectRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setState((prev) => ({
          ...prev,
          activeEffects: data.effects || [],
        }));
      }
    });

    return unsubscribe;
  }, [user, currentProjectId]);

  const saveToFirestore = useCallback((effects: VFXEffect[]) => {
    if (!user || !currentProjectId) return;

    const projectRef = doc(db, 'users', user.uid, 'projects', currentProjectId);
    setDoc(projectRef, {
      effects,
      updatedAt: serverTimestamp(),
      userId: user.uid,
      title: "My NovaLens Composition"
    }, { merge: true });
  }, [user, currentProjectId]);

  const addEffect = useCallback((effect: VFXEffect) => {
    setState((prev) => {
      const newState = {
        ...prev,
        activeEffects: [...prev.activeEffects, effect],
      };
      saveToFirestore(newState.activeEffects);
      return newState;
    });
    addLog(`Effect injected: ${effect.name}`, 'ai');
  }, [addLog, saveToFirestore]);

  const removeEffect = useCallback((id: string) => {
    setState((prev) => {
      const newState = {
        ...prev,
        activeEffects: prev.activeEffects.filter((e) => e.id !== id),
      };
      saveToFirestore(newState.activeEffects);
      return newState;
    });
  }, [saveToFirestore]);

  const updateTelemetry = useCallback((fps: number, latency: number, confidence: number) => {
    setState((prev) => ({ ...prev, fps, latency, trackingConfidence: confidence }));
  }, []);

  const setModelLoading = useCallback((loading: boolean) => {
    setState((prev) => ({ ...prev, isModelLoading: loading }));
  }, []);

  return {
    state,
    logs,
    user,
    addEffect,
    removeEffect,
    updateTelemetry,
    setModelLoading,
    addLog,
  };
}
