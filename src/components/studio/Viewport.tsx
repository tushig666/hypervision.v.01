
"use client";

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Camera, Upload, Loader2, X, Target, Box as BoxIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Canvas } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import { VFXScene } from './VFXScene';
import { MediaSource, VFXEffect, TrackingAnchor, DetectedObject } from '@/engine/types';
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
  ObjectDetectorResult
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
  const { setAnchors, setDetections, updatePerformance, addLog } = useStudioStore();
  
  const [isInitializing, setIsInitializing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [handLandmarker, setHandLandmarker] = useState<HandLandmarker | null>(null);
  const [poseLandmarker, setPoseLandmarker] = useState<PoseLandmarker | null>(null);
  const [faceLandmarker, setFaceLandmarker] = useState<FaceLandmarker | null>(null);
  const [objectDetector, setObjectDetector] = useState<ObjectDetector | null>(null);
  
  const requestRef = useRef<number>();

  useEffect(() => {
    const initVisionTasks = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
        );
        
        // 1. Initialize Kinematic Core (Critical)
        const [hand, pose, face] = await Promise.all([
          HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
              delegate: "GPU"
            },
            runningMode: "VIDEO",
            numHands: 2
          }),
          PoseLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task",
              delegate: "GPU"
            },
            runningMode: "VIDEO",
            numPoses: 1
          }),
          FaceLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
              delegate: "GPU"
            },
            runningMode: "VIDEO",
            outputFaceBlendshapes: true,
            outputFacialTransformationMatrixes: true
          })
        ]);

        setHandLandmarker(hand);
        setPoseLandmarker(pose);
        setFaceLandmarker(face);

        // 2. Initialize Object Detection (Non-critical fallback)
        try {
          const detector = await ObjectDetector.createFromOptions(vision, {
            baseOptions: {
              // Try the most stable task URL
              modelAssetPath: "https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.task",
              delegate: "GPU"
            },
            runningMode: "VIDEO",
            scoreThreshold: 0.5,
            maxResults: 5
          });
          setObjectDetector(detector);
          addLog("Neural Core initialized: Vision, Pose, and Object Detection active.", "info");
        } catch (detError) {
          console.warn("Object Detection failed to load:", detError);
          addLog("Neural Core partially active: Object Detection offline.", "warn");
        }

      } catch (e) {
        console.error("Neural Core Init Error:", e);
        setError("Neural core failed to load. Check browser compatibility.");
        addLog("Neural Core failed to initialize.", "error");
      }
    };
    initVisionTasks();
  }, [addLog]);

  const detect = useCallback(() => {
    if (videoRef.current && videoRef.current.readyState >= 2) {
      const startTimeMs = performance.now();
      
      const handResults = handLandmarker?.detectForVideo(videoRef.current, startTimeMs);
      const poseResults = poseLandmarker?.detectForVideo(videoRef.current, startTimeMs);
      const faceResults = faceLandmarker?.detectForVideo(videoRef.current, startTimeMs);
      const objectResults = objectDetector?.detectForVideo(videoRef.current, startTimeMs);
      
      processResults(handResults, poseResults, faceResults, objectResults);
      
      const latency = performance.now() - startTimeMs;
      updatePerformance({ latency: Math.round(latency), fps: 60 });
    }
    requestRef.current = requestAnimationFrame(detect);
  }, [handLandmarker, poseLandmarker, faceLandmarker, objectDetector, updatePerformance]);

  const processResults = (
    handResults?: HandLandmarkerResult,
    poseResults?: PoseLandmarkerResult,
    faceResults?: FaceLandmarkerResult,
    objectResults?: ObjectDetectorResult
  ) => {
    const newAnchors: Record<string, TrackingAnchor> = {};
    const timestamp = Date.now();

    const mapLM = (lm: any) => ({
      x: (lm.x - 0.5) * -7.5,
      y: (lm.y - 0.5) * -4.5,
      z: (lm.z || 0) * -2
    });

    // 1. PROCESS HANDS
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

    // 2. PROCESS POSE
    if (poseResults?.landmarks && poseResults.landmarks.length > 0) {
      const landmarks = poseResults.landmarks[0];
      const leftShoulder = landmarks[11];
      const rightShoulder = landmarks[12];
      
      const midShoulder = {
        x: (leftShoulder.x + rightShoulder.x) / 2,
        y: (leftShoulder.y + rightShoulder.y) / 2,
        z: (leftShoulder.z + rightShoulder.z) / 2
      };

      const pos = mapLM(midShoulder);
      const vL = new THREE.Vector3(leftShoulder.x, leftShoulder.y, leftShoulder.z);
      const vR = new THREE.Vector3(rightShoulder.x, rightShoulder.y, rightShoulder.z);
      const shoulderVec = new THREE.Vector3().subVectors(vR, vL).normalize();
      const up = new THREE.Vector3(0, 1, 0);
      const forward = new THREE.Vector3().crossVectors(shoulderVec, up).normalize();
      
      const rotationMatrix = new THREE.Matrix4().makeBasis(shoulderVec, up, forward);
      const quaternion = new THREE.Quaternion().setFromRotationMatrix(rotationMatrix);

      newAnchors['back'] = {
        ...pos,
        rotation: { x: quaternion.x, y: quaternion.y, z: quaternion.z, w: quaternion.w },
        confidence: 0.8, lastUpdate: timestamp, type: 'back'
      };
      newAnchors['body'] = { ...pos, confidence: 0.8, lastUpdate: timestamp, type: 'body' };
    }

    // 3. PROCESS FACE
    if (faceResults?.faceLandmarks && faceResults.faceLandmarks.length > 0) {
      const landmarks = faceResults.faceLandmarks[0];
      const nose = landmarks[1];
      const headTop = landmarks[10];
      const chin = landmarks[152];
      const pos = mapLM(nose);
      
      const vNose = new THREE.Vector3(nose.x, nose.y, nose.z);
      const vTop = new THREE.Vector3(headTop.x, headTop.y, headTop.z);
      const vChin = new THREE.Vector3(chin.x, chin.y, chin.z);
      
      const up = new THREE.Vector3().subVectors(vTop, vChin).normalize();
      const right = new THREE.Vector3(1, 0, 0);
      const forward = new THREE.Vector3().crossVectors(right, up).normalize();
      
      const rotationMatrix = new THREE.Matrix4().makeBasis(right, up, forward);
      const quaternion = new THREE.Quaternion().setFromRotationMatrix(rotationMatrix);

      newAnchors['head'] = {
        ...pos,
        rotation: { x: quaternion.x, y: quaternion.y, z: quaternion.z, w: quaternion.w },
        confidence: 0.9, lastUpdate: timestamp, type: 'head'
      };
    }

    setAnchors(newAnchors);

    // 4. PROCESS OBJECTS
    if (objectResults?.detections) {
      const currentDetections: DetectedObject[] = objectResults.detections.map((det, idx) => {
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
      setDetections(currentDetections);
    }

    if (debugMode) drawDebug(handResults, poseResults, faceResults, objectResults);
  };

  const drawDebug = (hands?: HandLandmarkerResult, pose?: PoseLandmarkerResult, face?: FaceLandmarkerResult, objects?: ObjectDetectorResult) => {
    if (!canvasRef.current || !videoRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    const width = canvasRef.current.width;
    const height = canvasRef.current.height;
    ctx.clearRect(0, 0, width, height);
    
    // Hands
    if (hands?.landmarks) {
      ctx.fillStyle = '#477AFF';
      hands.landmarks.forEach(lms => lms.forEach(lm => {
        ctx.beginPath(); ctx.arc(lm.x * width, lm.y * height, 3, 0, Math.PI * 2); ctx.fill();
      }));
    }
    
    // Objects
    if (objects?.detections) {
      objects.detections.forEach(det => {
        const box = det.boundingBox!;
        ctx.strokeStyle = '#00BFFF';
        ctx.lineWidth = 2;
        ctx.strokeRect(box.originX, box.originY, box.width, box.height);
        
        ctx.fillStyle = '#00BFFF';
        ctx.font = 'bold 12px Inter';
        const label = `${det.categories[0].categoryName} (${Math.round(det.categories[0].score * 100)}%)`;
        ctx.fillText(label, box.originX, box.originY - 5);
      });
    }

    // Pose & Face simplified for debug clarity
    if (pose?.landmarks) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      pose.landmarks.forEach(lms => lms.forEach(lm => {
        if (lm.visibility > 0.5) {
          ctx.beginPath(); ctx.arc(lm.x * width, lm.y * height, 2, 0, Math.PI * 2); ctx.fill();
        }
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
      setError('Neural sensors offline. Check permissions.');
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
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex flex-col items-center justify-center bg-[#0F0F11] z-40 p-12 text-center">
            <div className="w-20 h-20 rounded-3xl bg-primary/5 border border-primary/20 flex items-center justify-center mb-8">
              <Camera className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-3xl font-headline font-bold mb-4 tracking-tight">Studio Ready</h2>
            <p className="text-white/40 max-w-sm mb-12 text-sm">Enable your camera to begin real-time neural tracking and 3D visual effects.</p>
            {error && <div className="px-4 py-2 bg-red-500/10 border border-red-500/20 rounded-full mb-10 text-red-400 text-[10px] font-bold uppercase tracking-widest">{error}</div>}
            <div className="flex flex-col sm:flex-row gap-4">
              <Button onClick={() => onMediaSelect('camera')} className="h-14 px-10 bg-primary hover:bg-primary/90 font-bold tracking-widest text-xs rounded-2xl shadow-xl transition-all">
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
