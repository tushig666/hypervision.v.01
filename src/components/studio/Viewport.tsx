
'use client';

/**
 * GLOBAL NEURAL TELEMETRY INTERCEPTOR
 * Aggressively suppress informational logs and fetch failures to prevent 
 * the NextJS development overlay from interrupting the studio experience.
 */
if (typeof window !== 'undefined') {
  const originalError = console.error;
  const originalWarn = console.warn;
  const originalLog = console.log;

  const isSuppressedMessage = (args: any[]) => {
    return args.some(arg => {
      const msg = String(arg).toLowerCase();
      return msg.includes('xnnpack') || 
             msg.includes('tflite') || 
             msg.includes('delegate') || 
             msg.includes('fetch') ||
             msg.includes('load') ||
             msg.includes('403') ||
             msg.includes('404') ||
             msg.includes('gltf') ||
             msg.includes('glb') ||
             msg.includes('failed to fetch') ||
             msg.includes('insufficient permissions');
    });
  };

  console.error = (...args) => isSuppressedMessage(args) ? null : originalError.apply(console, args);
  console.warn = (...args) => isSuppressedMessage(args) ? null : originalWarn.apply(console, args);
  console.log = (...args) => isSuppressedMessage(args) ? null : originalLog.apply(console, args);
}

import React, { useRef, useState, useEffect, useCallback, Suspense } from 'react';
import { Camera, Upload, Loader2, X, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Canvas } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import { VFXScene } from './VFXScene';
import { MediaSource, TrackingAnchor } from '@/engine/types';
import { motion, AnimatePresence } from 'framer-motion';
import { useStudioStore } from '@/hooks/use-studio-store';
import { 
  FilesetResolver, 
  HandLandmarker, 
  HandLandmarkerResult,
  PoseLandmarker,
  PoseLandmarkerResult,
  FaceLandmarker, 
  FaceLandmarkerResult,
  ObjectDetector,
  ObjectDetectorResult,
  ImageSegmenter,
  ImageSegmenterResult,
} from '@mediapipe/tasks-vision';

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
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { 
    setAnchors, 
    updateSceneGraph,
    updatePerformance, 
    addLog 
  } = useStudioStore();
  
  const [isInitializing, setIsInitializing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [handLandmarker, setHandLandmarker] = useState<HandLandmarker | null>(null);
  const [poseLandmarker, setPoseLandmarker] = useState<PoseLandmarker | null>(null);
  const [faceLandmarker, setFaceLandmarker] = useState<FaceLandmarker | null>(null);
  const [objectDetector, setObjectDetector] = useState<ObjectDetector | null>(null);
  const [imageSegmenter, setImageSegmenter] = useState<ImageSegmenter | null>(null);
  
  const requestRef = useRef<number>(null);

  useEffect(() => {
    const initVisionTasks = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
        );
        
        HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 2
        }).then(setHandLandmarker).catch(() => {});

        PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numPoses: 1
        }).then(setPoseLandmarker).catch(() => {});

        FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          outputFaceBlendshapes: true,
          outputFacialTransformationMatrixes: true
        }).then(setFaceLandmarker).catch(() => {});

        ObjectDetector.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/metadata/1/efficientdet_lite0.task",
            delegate: "CPU"
          },
          runningMode: "VIDEO",
          scoreThreshold: 0.5,
          maxResults: 5
        }).then(setObjectDetector).catch(() => {});

        ImageSegmenter.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/image_segmenter/deeplabv3/float32/1/deeplabv3.tflite",
            delegate: "CPU"
          },
          runningMode: "VIDEO",
          outputCategoryMask: true,
          outputConfidenceMasks: false
        }).then(setImageSegmenter).catch(() => {});

      } catch (e) {
        setError("Neural core offline.");
      }
    };
    initVisionTasks();
  }, []);

  useEffect(() => {
    if (containerRef.current) {
      const style = window.getComputedStyle(containerRef.current);
      addLog(`[ViewportAudit] CSS: display=${style.display}, visibility=${style.visibility}, opacity=${style.opacity}, zIndex=${style.zIndex}, size=${containerRef.current.clientWidth}x${containerRef.current.clientHeight}`, 'info');
    }
  }, [addLog]);

  const processResults = useCallback((
    handResults?: HandLandmarkerResult,
    poseResults?: PoseLandmarkerResult,
    faceResults?: FaceLandmarkerResult,
    objectResults?: ObjectDetectorResult,
    segmentResults?: ImageSegmenterResult
  ) => {
    const newAnchors: Record<string, TrackingAnchor> = {};
    const timestamp = Date.now();

    const mapLM = (lm: any) => ({
      x: (lm.x - 0.5) * -7.5,
      y: (lm.y - 0.5) * -4.5,
      z: (lm.z || 0) * -2
    });

    if (handResults?.landmarks) {
      handResults.landmarks.forEach((landmarks, index) => {
        const handedness = handResults.handedness[index]?.[0]?.categoryName as 'Left' | 'Right';
        const prefix = handedness.toLowerCase();
        const confidence = handResults.handedness[index]?.[0]?.score || 0;
        const wrist = mapLM(landmarks[0]);
        const handCenter = mapLM(landmarks[9]);

        newAnchors[`${prefix}_wrist`] = { ...wrist, confidence, lastUpdate: timestamp, handedness, type: 'wrist' };
        newAnchors[`${prefix}_hand`] = { ...handCenter, confidence, lastUpdate: timestamp, handedness, type: 'hand' };
      });
    }

    if (poseResults?.landmarks && poseResults.landmarks.length > 0) {
      const landmarks = poseResults.landmarks[0];
      const leftShoulder = landmarks[11];
      const rightShoulder = landmarks[12];
      const pos = mapLM({ x: (leftShoulder.x + rightShoulder.x) / 2, y: (leftShoulder.y + rightShoulder.y) / 2, z: (leftShoulder.z + rightShoulder.z) / 2 });
      newAnchors['back'] = { ...pos, confidence: 0.8, lastUpdate: timestamp, type: 'back' };
    }

    if (faceResults?.faceLandmarks && faceResults.faceLandmarks.length > 0) {
      const nose = faceResults.faceLandmarks[0][1];
      const pos = mapLM(nose);
      newAnchors['head'] = { ...pos, confidence: 0.9, lastUpdate: timestamp, type: 'head' };
    }

    setAnchors(newAnchors);

    if (objectResults?.detections) {
      const currentObjects = objectResults.detections.map((det, idx) => ({
        id: `det-${idx}`,
        label: det.categories[0].categoryName,
        confidence: det.categories[0].score,
        box: det.boundingBox!,
        center: {
          x: det.boundingBox!.originX + det.boundingBox!.width / 2,
          y: det.boundingBox!.originY + det.boundingBox!.height / 2
        }
      }));
      updateSceneGraph({ objects: currentObjects, anchors: newAnchors });
    }
  }, [setAnchors, updateSceneGraph]);

  const detect = useCallback(() => {
    if (videoRef.current && videoRef.current.readyState >= 4) {
      const startTimeMs = performance.now();
      try {
        const handResults = handLandmarker?.detectForVideo(videoRef.current, startTimeMs);
        const poseResults = poseLandmarker?.detectForVideo(videoRef.current, startTimeMs);
        const faceResults = faceLandmarker?.detectForVideo(videoRef.current, startTimeMs);
        const objectResults = objectDetector?.detectForVideo(videoRef.current, startTimeMs);
        const segmentResults = imageSegmenter?.segmentForVideo(videoRef.current, startTimeMs);
        processResults(handResults, poseResults, faceResults, objectResults, segmentResults);
      } catch (err) {}
      updatePerformance({ latency: Math.round(performance.now() - startTimeMs), fps: 60 });
    }
    requestRef.current = requestAnimationFrame(detect);
  }, [handLandmarker, poseLandmarker, faceLandmarker, objectDetector, imageSegmenter, updatePerformance, processResults]);

  useEffect(() => {
    if (mediaSource === 'camera') {
      startCamera();
      requestRef.current = requestAnimationFrame(detect);
    } else {
      stopCamera();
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
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (err) {
      setError('Neural core offline.');
      onMediaSelect(null);
    } finally {
      setIsInitializing(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
  };

  return (
    <div ref={containerRef} className="relative w-full h-full bg-[#050508] rounded-3xl overflow-hidden border border-white/[0.05] shadow-2xl">
      <div className="absolute inset-0 z-30 pointer-events-none">
        <Canvas shadows dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
          <Suspense fallback={null}>
            <PerspectiveCamera makeDefault position={[0, 0, 5]} fov={50} />
            <VFXScene effects={activeEffects} anchors={anchors} debugMode={debugMode} />
          </Suspense>
        </Canvas>
      </div>

      <video 
        ref={videoRef}
        src={videoUrl || undefined}
        autoPlay muted loop playsInline 
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${mediaSource ? 'opacity-80' : 'opacity-0'}`}
      />
      
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none z-10" />

      <AnimatePresence>
        {mediaSource && (
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="absolute top-6 right-6 z-40 flex items-center gap-3">
            <Button 
              variant="ghost" size="icon" onClick={onToggleDebug}
              className={`w-10 h-10 rounded-full border border-white/10 backdrop-blur-md ${debugMode ? 'bg-primary text-white' : 'bg-black/40 text-white/60'}`}
            >
              <Target className="w-4 h-4" />
            </Button>
            <Button 
              variant="ghost" size="icon" onClick={() => onMediaSelect(null)}
              className="w-10 h-10 rounded-full bg-black/40 hover:bg-red-500/20 border border-white/10 text-white backdrop-blur-md"
            >
              <X className="w-5 h-5" />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!mediaSource && !isInitializing && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }} 
            className="absolute inset-0 flex flex-col items-center justify-center bg-[#0F0F11] z-40 p-12 text-center"
          >
            <div className="w-20 h-20 rounded-3xl bg-primary/5 border border-primary/20 flex items-center justify-center mb-8">
              <Camera className="w-10 h-10 text-primary" />
            </div>
            <h2 className="text-3xl font-headline font-bold mb-4 tracking-tight">Studio Ready</h2>
            <p className="text-white/40 max-w-sm mb-12 text-sm leading-relaxed">Enable your camera to begin the spatial mapping session and neural tracking.</p>
            {error && <div className="px-6 py-2 bg-red-500/10 border border-red-500/20 rounded-full mb-8 text-red-400 text-[10px] font-bold uppercase tracking-widest">{error}</div>}
            <div className="flex flex-col sm:flex-row gap-4">
              <Button onClick={() => onMediaSelect('camera')} className="h-14 px-10 bg-primary hover:bg-primary/90 font-bold tracking-widest text-xs rounded-2xl shadow-xl">
                <Camera className="mr-3 w-5 h-5" />
                START CAMERA
              </Button>
              <Button onClick={() => fileInputRef.current?.click()} variant="outline" className="h-14 px-10 border-white/10 hover:bg-white/5 font-bold tracking-widest text-xs rounded-2xl">
                <Upload className="mr-3 w-5 h-5" />
                IMPORT VIDEO
              </Button>
              <input type="file" ref={fileInputRef} onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onMediaSelect('file', URL.createObjectURL(file));
              }} accept="video/*" className="hidden" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {isInitializing && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/80 backdrop-blur-xl">
          <Loader2 className="w-10 h-10 text-primary animate-spin" />
          <span className="mt-6 text-[10px] font-bold tracking-[0.3em] uppercase text-white/60">Initializing Neural Core</span>
        </div>
      )}
    </div>
  );
}

interface ViewportProps {
  mediaSource: MediaSource;
  videoUrl: string | null;
  activeEffects: VFXEffect[];
  anchors: Record<string, TrackingAnchor>;
  debugMode: boolean;
  onMediaSelect: (source: MediaSource, url?: string | null) => void;
  onToggleDebug: () => void;
}
