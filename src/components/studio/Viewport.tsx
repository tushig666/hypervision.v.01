"use client";

import React, { useRef, useState, useEffect } from 'react';
import { Camera, Upload, Play, Loader2, AlertCircle, X, Terminal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Canvas } from '@react-three/fiber';
import { PerspectiveCamera, Environment, Stats } from '@react-three/drei';
import { VFXScene } from './VFXScene';
import { MediaSource, VFXEffect, TrackingAnchor } from '@/engine/types';
import { motion, AnimatePresence } from 'framer-motion';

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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isInitializing, setIsInitializing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (mediaSource === 'camera') {
      startCamera();
    } else if (!mediaSource) {
      stopCamera();
    }
  }, [mediaSource]);

  const startCamera = async () => {
    setIsInitializing(true);
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          width: { ideal: 1280 }, 
          height: { ideal: 720 },
          frameRate: { ideal: 60 } 
        } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (err: any) {
      console.error(err);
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

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      onMediaSelect('file', url);
    }
  };

  return (
    <div className="relative w-full h-full bg-[#050508] rounded-3xl overflow-hidden border border-white/[0.05] shadow-2xl">
      
      {/* 3D RENDERING LAYER - Higher priority and matched FOV */}
      <div className="absolute inset-0 z-30 pointer-events-none">
        <Canvas shadows dpr={[1, 2]} gl={{ antialias: true, alpha: true }}>
          <PerspectiveCamera makeDefault position={[0, 0, 5]} fov={50} />
          <VFXScene effects={activeEffects} anchors={anchors} debugMode={debugMode} />
          <Environment preset="night" />
          {debugMode && <Stats className="!top-2 !left-2" />}
        </Canvas>
      </div>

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
      
      {/* HUD OVERLAY */}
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
              className={`w-10 h-10 rounded-full border border-white/10 backdrop-blur-md transition-colors ${debugMode ? 'bg-primary text-white' : 'bg-black/40 text-white/60'}`}
            >
              <Terminal className="w-4 h-4" />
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
            
            <h2 className="text-3xl font-headline font-bold mb-4 tracking-tight">Studio Initialized</h2>
            <p className="text-white/40 max-w-sm mb-12 text-sm leading-relaxed">
              Enable your camera or upload a cinematic sequence to begin injecting AI visual effects.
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
                START SENSOR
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
                onChange={handleFileUpload} 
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
            <span className="mt-6 text-[10px] font-bold tracking-[0.3em] uppercase text-white/60">Calibrating Optics</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
