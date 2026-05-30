
'use client';

import React, { useRef, useState, useEffect, useCallback, Suspense } from 'react';
import { Button } from '@/components/ui/button';
import { Canvas } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import { VFXScene } from './VFXScene';
import { useStudioActions } from '@/hooks/use-studio-store';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FilesetResolver, 
  HandLandmarker, 
  PoseLandmarker,
  FaceLandmarker, 
} from '@mediapipe/tasks-vision';

export function Viewport({ 
  mediaSource, 
  videoUrl, 
  onMediaSelect,
}: any) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const { setAnchors, updatePerformance } = useStudioActions();
  
  const [isInitializing, setIsInitializing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modelsReady, setModelsReady] = useState(false);
  
  const tasksRef = useRef<{
    hands?: HandLandmarker;
    poses?: PoseLandmarker;
    faces?: FaceLandmarker;
  }>({});
  
  const requestRef = useRef<number>(null);

  useEffect(() => {
    // Filter informational noise from vision engine
    const originalError = console.error;
    console.error = (...args: any[]) => {
      if (args[0] && typeof args[0] === 'string' && (args[0].includes('XNNPACK') || args[0].includes('delegate'))) return;
      originalError(...args);
    };
    return () => { console.error = originalError; };
  }, []);

  useEffect(() => {
    const initTasks = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm");
        const baseOptions = { delegate: "CPU" as const };

        tasksRef.current.hands = await HandLandmarker.createFromOptions(vision, {
          baseOptions: { ...baseOptions, modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task" },
          runningMode: "VIDEO", numHands: 2
        });
        
        tasksRef.current.poses = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: { ...baseOptions, modelAssetPath: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task" },
          runningMode: "VIDEO", numPoses: 1
        });
        
        tasksRef.current.faces = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: { ...baseOptions, modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task" },
          runningMode: "VIDEO"
        });

        setModelsReady(true);
      } catch (e) {
        console.warn("Vision Core Offline:", e);
        setError("Vision Core Offline.");
      }
    };
    initTasks();
  }, []);

  const detect = useCallback(() => {
    if (
      videoRef.current && 
      videoRef.current.readyState >= 4 && 
      videoRef.current.videoWidth > 0 &&
      modelsReady
    ) {
      const ts = performance.now();
      const anchors: any = {};
      
      // DYNAMIC FRUSTUM CALCULATION
      // FOV 50 at dist 5 yields specific world units
      const aspect = videoRef.current.videoWidth / videoRef.current.videoHeight;
      const vHeight = 2 * 5 * Math.tan((50 * Math.PI) / 360);
      const vWidth = vHeight * aspect;

      const mapLM = (lm: any) => ({
        x: (0.5 - lm.x) * vWidth, 
        y: (0.5 - lm.y) * vHeight,
        z: (lm.z || 0) * -2.0 // Stabilized depth
      });

      try {
        const h = tasksRef.current.hands?.detectForVideo(videoRef.current, ts);
        const p = tasksRef.current.poses?.detectForVideo(videoRef.current, ts);
        const f = tasksRef.current.faces?.detectForVideo(videoRef.current, ts);

        // 1. PALM-CENTER HAND ANCHOR
        if (h?.landmarks) {
          h.landmarks.forEach((lms, i) => {
            const side = h.handedness[i]?.[0]?.categoryName.toLowerCase() || 'right';
            const correctedSide = side === 'left' ? 'right' : 'left'; // Mirror logic
            
            // Average of wrist(0) and middle-MCP(9) for "Stickiness"
            if (lms[0] && lms[9]) { 
              const palmCenter = {
                x: (lms[0].x + lms[9].x) / 2,
                y: (lms[0].y + lms[9].y) / 2,
                z: (lms[0].z + lms[9].z) / 2
              };
              anchors[`${correctedSide}_hand`] = { ...mapLM(palmCenter), confidence: 0.9, lastUpdate: Date.now(), type: 'hand' };
            }
          });
        }
        
        // 2. FOREHEAD FACE ANCHOR (Landmark 10 = Top center forehead)
        if (f?.faceLandmarks?.[0]) {
          const forehead = f.faceLandmarks[0][10]; 
          if (forehead) {
            anchors['head'] = { ...mapLM(forehead), confidence: 0.9, lastUpdate: Date.now(), type: 'head' };
          }
        }

        // 3. SHOULDER MIDPOINT POSE ANCHOR
        if (p?.landmarks?.[0]) {
          const l = p.landmarks[0];
          if (l[11] && l[12]) {
            const shoulderMid = { 
              x: (l[11].x + l[12].x) / 2, 
              y: (l[11].y + l[12].y) / 2, 
              z: (l[11].z + l[12].z) / 2 
            };
            anchors['back'] = { ...mapLM(shoulderMid), confidence: 0.8, lastUpdate: Date.now(), type: 'back' };
          }
        }

        setAnchors(anchors);
        updatePerformance({ latency: Math.round(performance.now() - ts), fps: 60 });
      } catch (err) { /* Silent skip */ }
    }
    requestRef.current = requestAnimationFrame(detect);
  }, [setAnchors, updatePerformance, modelsReady]);

  useEffect(() => {
    if (mediaSource === 'camera') {
      const start = async () => {
        setIsInitializing(true);
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
              facingMode: 'user',
              width: { ideal: 1280 },
              height: { ideal: 720 }
            } 
          });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.onloadedmetadata = () => {
              videoRef.current?.play();
              requestRef.current = requestAnimationFrame(detect);
            };
          }
        } catch (e) { setError("Camera Access Denied."); }
        finally { setIsInitializing(false); }
      };
      start();
    } else if (mediaSource === 'file') {
      if (videoRef.current) {
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play();
          requestRef.current = requestAnimationFrame(detect);
        };
      }
    } else {
      if (videoRef.current?.srcObject) (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    }
    return () => { if (requestRef.current) cancelAnimationFrame(requestRef.current); };
  }, [mediaSource, detect]);

  return (
    <div ref={containerRef} className="relative w-full h-full bg-black rounded-3xl overflow-hidden border border-white/5">
      <div className="absolute inset-0 z-30 pointer-events-none">
        <Canvas shadows gl={{ antialias: true, alpha: true }}>
          <Suspense fallback={null}>
            <PerspectiveCamera makeDefault position={[0, 0, 5]} fov={50} />
            <VFXScene />
          </Suspense>
        </Canvas>
      </div>

      <video 
        ref={videoRef}
        src={videoUrl || undefined}
        autoPlay muted loop playsInline 
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 -scale-x-100 ${mediaSource ? 'opacity-80' : 'opacity-0'}`}
      />

      <AnimatePresence>
        {!mediaSource && !isInitializing && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900 z-40 p-8">
            <h2 className="text-2xl font-bold mb-6">Initialize Session</h2>
            {error && <div className="mb-4 text-red-500 text-xs font-bold uppercase">{error}</div>}
            <div className="flex gap-4">
              <Button onClick={() => onMediaSelect('camera')} className="bg-primary px-8 h-12">START CAMERA</Button>
              <Button onClick={() => fileInputRef.current?.click()} variant="outline" className="h-12">UPLOAD VIDEO</Button>
              <input type="file" ref={fileInputRef} onChange={(e) => onMediaSelect('file', URL.createObjectURL(e.target.files![0]))} className="hidden" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
