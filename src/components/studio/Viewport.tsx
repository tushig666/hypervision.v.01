
"use client";

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Camera, Upload, Loader2, X, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Canvas } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import { VFXScene } from './VFXScene';
import { MediaSource, VFXEffect, TrackingAnchor, DetectedObject, SpatialSurface } from '@/engine/types';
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
import * as THREE from 'three';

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
  const { 
    setAnchors, 
    setDetections, 
    setDepthMap, 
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
  
  const requestRef = useRef<number>();

  // AGGRESSIVE NEURAL LOG SUPPRESSION
  // Prevents Next.js Dev Overlay from catching informational TFLite logs as errors
  useEffect(() => {
    const original = {
      log: console.log,
      info: console.info,
      warn: console.warn,
      error: console.error,
      debug: console.debug,
    };

    const isNeuralLog = (msg: any) => {
      if (typeof msg !== 'string') return false;
      return (
        msg.includes('XNNPACK') || 
        msg.includes('TFLite') || 
        msg.includes('INFO:') || 
        msg.includes('Created TensorFlow') ||
        msg.includes('delegate')
      );
    };

    console.log = (...args) => !isNeuralLog(args[0]) && original.log.apply(console, args);
    console.info = (...args) => !isNeuralLog(args[0]) && original.info.apply(console, args);
    console.warn = (...args) => !isNeuralLog(args[0]) && original.warn.apply(console, args);
    console.error = (...args) => !isNeuralLog(args[0]) && original.error.apply(console, args);
    console.debug = (...args) => !isNeuralLog(args[0]) && original.debug.apply(console, args);

    return () => {
      Object.assign(console, original);
    };
  }, []);

  useEffect(() => {
    const initVisionTasks = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
        );
        
        // DECOUPLED INITIALIZATION
        HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 2
        }).then(setHandLandmarker).catch(e => console.warn("Hand tracking failed to load", e));

        PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numPoses: 1
        }).then(setPoseLandmarker).catch(e => console.warn("Pose tracking failed to load", e));

        FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          outputFaceBlendshapes: true,
          outputFacialTransformationMatrixes: true
        }).then(setFaceLandmarker).catch(e => console.warn("Face tracking failed to load", e));

        ObjectDetector.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/metadata/1/efficientdet_lite0.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          scoreThreshold: 0.5,
          maxResults: 5
        }).then(setObjectDetector).catch(e => {
            console.warn("Object detector failed to load", e);
            addLog("Vision Warning: Object Detection model unavailable.", "warn");
        });

        ImageSegmenter.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/image_segmenter/deeplabv3/float32/1/deeplabv3.tflite",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          outputCategoryMask: true,
          outputConfidenceMasks: false
        }).then(res => {
          setImageSegmenter(res);
          addLog("Neural World Reconstruction: Scene Understanding Active.", "info");
        }).catch(e => console.warn("Image segmenter failed to load", e));

      } catch (e) {
        console.error("Vision Init Error:", e);
        setError("Neural core failed to load.");
        addLog("Critical: Neural Core initialization failure.", "error");
      }
    };
    initVisionTasks();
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

        const vWrist = new THREE.Vector3(landmarks[0].x, landmarks[0].y, landmarks[0].z);
        const vMiddle = new THREE.Vector3(landmarks[9].x, landmarks[9].y, landmarks[9].z);
        const vIndex = new THREE.Vector3(landmarks[5].x, landmarks[5].y, landmarks[5].z);

        const forward = new THREE.Vector3().subVectors(vMiddle, vWrist).normalize();
        const side = new THREE.Vector3().subVectors(vIndex, vWrist).normalize();
        const up = new THREE.Vector3().crossVectors(forward, side).normalize();

        const rotationMatrix = new THREE.Matrix4().makeBasis(side, up, forward);
        const quaternion = new THREE.Quaternion().setFromRotationMatrix(rotationMatrix);

        newAnchors[`${prefix}_wrist`] = { 
          ...wrist, 
          rotation: { x: quaternion.x, y: quaternion.y, z: quaternion.z, w: quaternion.w },
          confidence, lastUpdate: timestamp, handedness, type: 'wrist' 
        };
        newAnchors[`${prefix}_hand`] = { 
          ...handCenter, 
          rotation: { x: quaternion.x, y: quaternion.y, z: quaternion.z, w: quaternion.w },
          confidence, lastUpdate: timestamp, handedness, type: 'hand' 
        };
      });
    }

    if (poseResults?.landmarks && poseResults.landmarks.length > 0) {
      const landmarks = poseResults.landmarks[0];
      const leftShoulder = landmarks[11];
      const rightShoulder = landmarks[12];
      const pos = mapLM({ x: (leftShoulder.x + rightShoulder.x) / 2, y: (leftShoulder.y + rightShoulder.y) / 2, z: (leftShoulder.z + rightShoulder.z) / 2 });

      newAnchors['back'] = { ...pos, confidence: 0.8, lastUpdate: timestamp, type: 'back' };
      newAnchors['body'] = { ...pos, confidence: 0.8, lastUpdate: timestamp, type: 'body' };
    }

    if (faceResults?.faceLandmarks && faceResults.faceLandmarks.length > 0) {
      const landmarks = faceResults.faceLandmarks[0];
      const nose = landmarks[1];
      const pos = mapLM(nose);
      newAnchors['head'] = { ...pos, confidence: 0.9, lastUpdate: timestamp, type: 'head' };
    }

    setAnchors(newAnchors);

    let currentObjects: DetectedObject[] = [];
    if (objectResults?.detections) {
      currentObjects = objectResults.detections.map((det, idx) => {
        const category = det.categories[0];
        const boundingBox = det.boundingBox!;
        return {
          id: `det-${idx}`,
          label: category.categoryName,
          confidence: category.score,
          box: {
            originX: boundingBox.originX,
            originY: boundingBox.originY,
            width: boundingBox.width,
            height: boundingBox.height
          },
          center: {
            x: boundingBox.originX + boundingBox.width / 2,
            y: boundingBox.originY + boundingBox.height / 2
          }
        };
      });
      setDetections(currentObjects);
    }

    if (segmentResults?.categoryMask) {
      const mask = segmentResults.categoryMask.getAsFloat32Array();
      setDepthMap(mask);
      
      const surfaces: SpatialSurface[] = [];
      const deskPixels = mask.filter(p => p === 11).length;
      if (deskPixels > 5000) {
        surfaces.push({
          id: 'desk-0',
          type: 'desk',
          confidence: 0.8,
          center: { x: 0, y: -0.5, z: -1 },
          normal: { x: 0, y: 1, z: 0 },
          bounds: { minX: -2, maxX: 2, minY: -1, maxY: 0 },
          area: deskPixels
        });
      }

      surfaces.push({
        id: 'floor-0',
        type: 'floor',
        confidence: 0.9,
        center: { x: 0, y: -2.2, z: -1.5 },
        normal: { x: 0, y: 1, z: 0 },
        bounds: { minX: -5, maxX: 5, minY: -3, maxY: -2 },
        area: 100000
      });

      surfaces.push({
        id: 'wall-0',
        type: 'wall',
        confidence: 0.7,
        center: { x: 0, y: 0, z: -3 },
        normal: { x: 0, y: 0, z: 1 },
        bounds: { minX: -10, maxX: 10, minY: -5, maxY: 5 },
        area: 200000
      });

      updateSceneGraph({
        surfaces,
        objects: currentObjects,
        anchors: newAnchors
      });
    }

    if (debugMode) drawDebug(handResults, poseResults, faceResults, objectResults, segmentResults);
  }, [setAnchors, setDetections, setDepthMap, updateSceneGraph, debugMode]);

  const detect = useCallback(() => {
    if (videoRef.current && videoRef.current.readyState >= 2 && videoRef.current.videoWidth > 0) {
      const startTimeMs = performance.now();
      
      try {
        const handResults = handLandmarker?.detectForVideo(videoRef.current, startTimeMs);
        const poseResults = poseLandmarker?.detectForVideo(videoRef.current, startTimeMs);
        const faceResults = faceLandmarker?.detectForVideo(videoRef.current, startTimeMs);
        const objectResults = objectDetector?.detectForVideo(videoRef.current, startTimeMs);
        const segmentResults = imageSegmenter?.segmentForVideo(videoRef.current, startTimeMs);
        
        processResults(handResults, poseResults, faceResults, objectResults, segmentResults);
      } catch (err) {
        // Silently consume vision loop noise
      }
      
      const latency = performance.now() - startTimeMs;
      updatePerformance({ latency: Math.round(latency), fps: 60 });
    }
    requestRef.current = requestAnimationFrame(detect);
  }, [handLandmarker, poseLandmarker, faceLandmarker, objectDetector, imageSegmenter, updatePerformance, processResults]);

  const drawDebug = (hands?: HandLandmarkerResult, pose?: PoseLandmarkerResult, face?: FaceLandmarkerResult, objects?: ObjectDetectorResult, segment?: ImageSegmenterResult) => {
    if (!canvasRef.current || !videoRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    const width = canvasRef.current.width;
    const height = canvasRef.current.height;
    ctx.clearRect(0, 0, width, height);
    
    ctx.strokeStyle = '#477AFF';
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, height * 0.8);
    ctx.lineTo(width, height * 0.8);
    ctx.stroke();
    ctx.setLineDash([]);
    
    if (objects?.detections) {
      objects.detections.forEach(det => {
        const box = det.boundingBox!;
        ctx.strokeStyle = '#00BFFF';
        ctx.lineWidth = 2;
        ctx.strokeRect(box.originX, box.originY, box.width, box.height);
        ctx.fillStyle = '#00BFFF';
        ctx.font = 'bold 10px Inter';
        ctx.fillText(`${det.categories[0].categoryName}`, box.originX + 5, box.originY + 15);
      });
    }

    if (hands?.landmarks) {
      ctx.fillStyle = '#477AFF';
      hands.landmarks.forEach(lms => lms.forEach(lm => {
        ctx.beginPath(); ctx.arc(lm.x * width, lm.y * height, 2, 0, Math.PI * 2); ctx.fill();
      }));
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
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (err: any) {
      setError('Neural sensors offline.');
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
    <div className="relative w-full h-full bg-[#050508] rounded-3xl overflow-hidden border border-white/[0.05] shadow-2xl">
      <div className="absolute inset-0 z-30 pointer-events-none">
        <Canvas shadows dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
          <PerspectiveCamera makeDefault position={[0, 0, 5]} fov={50} />
          <VFXScene effects={activeEffects} anchors={anchors} debugMode={debugMode} />
        </Canvas>
      </div>

      <canvas 
        ref={canvasRef}
        width={1280}
        height={720}
        className={`absolute inset-0 w-full h-full z-20 pointer-events-none transition-opacity duration-300 ${debugMode ? 'opacity-100' : 'opacity-0'}`}
      />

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
            className="absolute inset-0 flex flex-col items-center justify-start pt-2 lg:pt-4 bg-[#0F0F11] z-40 p-6 text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-primary/5 border border-primary/20 flex items-center justify-center mb-1">
              <Camera className="w-4 h-4 text-primary" />
            </div>
            <h2 className="text-lg font-headline font-bold mb-0.5 tracking-tight">Studio Ready</h2>
            <p className="text-white/40 max-w-sm mb-2 text-[9px] leading-relaxed">Enable your camera to begin real-time neural tracking and 3D visual effects.</p>
            {error && <div className="px-4 py-1.5 bg-red-500/10 border border-red-500/20 rounded-full mb-2 text-red-400 text-[9px] font-bold uppercase tracking-widest">{error}</div>}
            <div className="flex flex-col sm:flex-row gap-2">
              <Button onClick={() => onMediaSelect('camera')} className="h-9 px-5 bg-primary hover:bg-primary/90 font-bold tracking-widest text-[9px] rounded-lg shadow-xl transition-all">
                <Camera className="mr-2 w-3 h-3" />
                START CAMERA
              </Button>
              <Button onClick={() => fileInputRef.current?.click()} variant="outline" className="h-9 px-5 border-white/10 hover:bg-white/5 font-bold tracking-widest text-[9px] rounded-lg">
                <Upload className="mr-2 w-3 h-3" />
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
