
"use client";

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Camera, Upload, Play, Loader2, AlertCircle, X, Terminal, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Canvas } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import { VFXScene } from './VFXScene';
import { MediaSource, VFXEffect, TrackingAnchor } from '@/engine/types';
import { motion, AnimatePresence } from 'framer-motion';
import { useStudioStore } from '@/hooks/use-studio-store';
import { FilesetResolver, HandLandmarker, HandLandmarkerResult } from '@mediapipe/tasks-vision';

interface ViewportProps {
  mediaSource: MediaSource;
  videoUrl: string | null;
  activeEffects: VFXEffect[];
  anchors: Record<string, TrackingAnchor>;
  debugMode: boolean;
  onMediaSelect: (source: MediaSource, url?: string | null) => void;
  onToggleDebug: () => void;
}

export function Viewport({ 
  mediaSource, 
  videoUrl, 
  activeEffects, 
  anchors, 
  debugMode,
  onMediaSelect,
  onToggleDebug
}: ViewportProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { setAnchors, updatePerformance } = useStudioStore();
  
  const [isInitializing, setIsInitializing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [handLandmarker, setHandLandmarker] = useState<HandLandmarker | null>(null);
  const requestRef = useRef<number>();

  // 1. MEDIAPIPE INITIALIZATION
  useEffect(() => {
    const initMediaPipe = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
        );
        const landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 2
        });
        setHandLandmarker(landmarker);
      } catch (e) {
        console.error("MediaPipe Init Error:", e);
        setError("Failed to load neural vision core.");
      }
    };
    initMediaPipe();
  }, []);

  // 2. DETECTION LOOP
  const detect = useCallback(() => {
    if (videoRef.current && handLandmarker && videoRef.current.readyState >= 2) {
      const startTimeMs = performance.now();
      const results = handLandmarker.detectForVideo(videoRef.current, startTimeMs);
      processResults(results);
      
      const latency = performance.now() - startTimeMs;
      updatePerformance({ latency: Math.round(latency), fps: 60 });
    }
    requestRef.current = requestAnimationFrame(detect);
  }, [handLandmarker, updatePerformance]);

  // 3. COORDINATE REMAPPING (MediaPipe -> Three.js World)
  const processResults = (results: HandLandmarkerResult) => {
    const newAnchors: Record<string, TrackingAnchor> = {};
    const timestamp = Date.now();

    if (results.landmarks && results.landmarks.length > 0) {
      results.landmarks.forEach((landmarks, index) => {
        const handedness = results.handedness[index]?.[0]?.categoryName as 'Left' | 'Right';
        const prefix = handedness.toLowerCase();
        const confidence = results.handedness[index]?.[0]?.score || 0;

        /**
         * mapLandmark
         * Converts MediaPipe 0..1 normalized coordinates to Three.js World Space.
         * The camera is at [0,0,5] with FOV 50.
         * At Z=0, the frustum height is approx 4.6.
         */
        const mapLandmark = (lm: any) => ({
          // X: Mirror and scale to approx [-3.5, 3.5] for standard aspect ratios
          x: (lm.x - 0.5) * -7, 
          // Y: Scale to approx [-2.3, 2.3]
          y: (lm.y - 0.5) * -4.5,
          // Z: Deeply scale normalized Z into scene depth
          z: lm.z * -3
        });

        // Landmark 0 is the Wrist (Primary Phase 2 Target)
        const wrist = mapLandmark(landmarks[0]);
        // Landmark 8 is the Index Finger Tip
        const indexTip = mapLandmark(landmarks[8]);

        newAnchors[`${prefix}_wrist`] = { ...wrist, confidence, lastUpdate: timestamp, handedness, type: 'wrist' };
        newAnchors[`${prefix}_hand`] = { ...wrist, confidence, lastUpdate: timestamp, handedness, type: 'hand' };
        newAnchors[`${prefix}_index`] = { ...indexTip, confidence, lastUpdate: timestamp, handedness, type: 'fingers' };
      });
    }

    setAnchors(newAnchors);
    if (debugMode) drawDebug(results);
  };

  const drawDebug = (results: HandLandmarkerResult) => {
    if (!canvasRef.current || !videoRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    
    if (results.landmarks) {
      results.landmarks.forEach((landmarks, index) => {
        const handedness = results.handedness[index]?.[0]?.categoryName;
        
        ctx.strokeStyle = '#477AFF';
        ctx.fillStyle = '#477AFF';
        ctx.lineWidth = 2;

        // Draw Wrist Landmark (Target)
        const wrist = landmarks[0];
        const wx = wrist.x * canvasRef.current!.width;
        const wy = wrist.y * canvasRef.current!.height;
        
        ctx.beginPath();
        ctx.arc(wx, wy, 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillText(`${handedness} Wrist`, wx + 10, wy);

        // Draw Skeleton
        landmarks.forEach(lm => {
          const x = lm.x * canvasRef.current!.width;
          const y = lm.y * canvasRef.current!.height;
          ctx.beginPath();
          ctx.arc(x, y, 2, 0, Math.PI * 2);
          ctx.fill();
        });
      });
    }
  };

  useEffect(() => {
    if (mediaSource === 'camera') {
      startCamera();
      requestRef.current = requestAnimationFrame(detect);
    } else {
      stopCamera();
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [mediaSource, detect]);

  const startCamera = async () => {
    setIsInitializing(true);
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          width: { ideal: 1280 }, 
          height: { ideal: 720 },
          facingMode: "user" 
        } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (err: any) {
      console.error("Camera Error:", err);
      setError('Neural sensor offline. Please check permissions.');
      onMediaSelect(null);
    } finally {
      setIsInitializing(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
  };

  return (
    <div className="relative w-full h-full bg-[#050508] rounded-3xl overflow-hidden border border-white/[0.05] shadow-2xl">
      {/* 3D RENDERING LAYER */}
      <div className="absolute inset-0 z-30 pointer-events-none">
        <Canvas shadows dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
          <PerspectiveCamera makeDefault position={[0, 0, 5]} fov={50} />
          <VFXScene effects={activeEffects} anchors={anchors} debugMode={debugMode} />
        </Canvas>
      </div>

      {/* VISION DEBUG OVERLAY */}
      <canvas 
        ref={canvasRef}
        width={1280}
        height={720}
        className={`absolute inset-0 w-full h-full z-20 pointer-events-none transition-opacity duration-300 ${debugMode ? 'opacity-100' : 'opacity-0'}`}
      />

      {/* VIDEO BACKGROUND LAYER */}
      <video 
        ref={videoRef}
        src={videoUrl || undefined}
        autoPlay 
        muted 
        loop
        playsInline 
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${mediaSource ? 'opacity-80' : 'opacity-0'}`}
      />
      
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none z-10" />

      {/* VIEWPORT CONTROLS */}
      <AnimatePresence>
        {mediaSource && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute top-6 right-6 z-40 flex items-center gap-3"
          >
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={onToggleDebug}
              title="Toggle Neural Debug"
              className={`w-10 h-10 rounded-full border border-white/10 backdrop-blur-md transition-colors ${debugMode ? 'bg-primary text-white' : 'bg-black/40 text-white/60'}`}
            >
              <Target className="w-4 h-4" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => onMediaSelect(null)}
              className="w-10 h-10 rounded-full bg-black/40 hover:bg-red-500/20 border border-white/10 text-white backdrop-blur-md"
            >
              <X className="w-5 h-5" />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ONBOARDING STATE */}
      <AnimatePresence>
        {!mediaSource && !isInitializing && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-[#0F0F11] z-40 p-12 text-center"
          >
            <div className="w-20 h-20 rounded-3xl bg-primary/5 border border-primary/20 flex items-center justify-center mb-8">
              <Camera className="w-8 h-8 text-primary" />
            </div>
            
            <h2 className="text-3xl font-headline font-bold mb-4 tracking-tight">Studio Ready</h2>
            <p className="text-white/40 max-w-sm mb-12 text-sm leading-relaxed">
              Enable your camera to begin real-time hand tracking and 3D visual effects.
            </p>
            
            {error && (
              <div className="flex items-center gap-2 px-4 py-2 bg-red-500/10 border border-red-500/20 rounded-full mb-10 text-red-400 text-[10px] font-bold uppercase tracking-widest">
                <AlertCircle className="w-3.5 h-3.5" />
                {error}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-4">
              <Button 
                onClick={() => onMediaSelect('camera')} 
                className="h-14 px-10 bg-primary hover:bg-primary/90 font-bold tracking-widest text-xs rounded-2xl shadow-xl transition-all"
              >
                <Camera className="mr-3 w-5 h-5" />
                START CAMERA
              </Button>
              
              <Button 
                onClick={() => fileInputRef.current?.click()}
                variant="outline" 
                className="h-14 px-10 border-white/10 hover:bg-white/5 font-bold tracking-widest text-xs rounded-2xl"
              >
                <Upload className="mr-3 w-5 h-5" />
                IMPORT VIDEO
              </Button>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onMediaSelect('file', URL.createObjectURL(file));
                }} 
                accept="video/*" 
                className="hidden" 
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LOADING OVERLAY */}
      <AnimatePresence>
        {isInitializing && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/80 backdrop-blur-xl"
          >
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
            <span className="mt-6 text-[10px] font-bold tracking-[0.3em] uppercase text-white/60">Initializing Neural Core</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
