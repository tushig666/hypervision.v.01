"use client";

import React, { useRef, useState, useEffect } from 'react';
import { Camera, Upload, Play, Loader2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Canvas } from '@react-three/fiber';
import { PerspectiveCamera, Environment } from '@react-three/drei';
import { VFXScene } from './VFXScene';
import { MediaSource, VFXEffect } from '@/engine/types';
import { motion, AnimatePresence } from 'framer-motion';

interface ViewportProps {
  mediaSource: MediaSource;
  videoUrl: string | null;
  activeEffects: VFXEffect[];
  onMediaSelect: (source: MediaSource, url?: string | null) => void;
}

export function Viewport({ mediaSource, videoUrl, activeEffects, onMediaSelect }: ViewportProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isInitializing, setIsInitializing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (mediaSource === 'camera') {
      startCamera();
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
          frameRate: { ideal: 30 }
        } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (err: any) {
      console.error(err);
      setError(err.name === 'NotAllowedError' ? 'Camera access denied.' : 'No camera found.');
      onMediaSelect(null);
    } finally {
      setIsInitializing(false);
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
    <div className="relative w-full h-full bg-[#050508] rounded-3xl overflow-hidden border border-white/[0.05] shadow-2xl group">
      
      {/* 3D RENDERING LAYER */}
      <div className="absolute inset-0 z-10 pointer-events-none">
        <Canvas shadows gl={{ antialias: true, alpha: true }}>
          <PerspectiveCamera makeDefault position={[0, 0, 5]} fov={45} />
          <VFXScene effects={activeEffects} />
          <Environment preset="studio" />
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
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${mediaSource ? 'opacity-60' : 'opacity-0'}`}
      />
      
      {/* HUD OVERLAY */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none z-20" />

      {/* ONBOARDING / EMPTY STATE */}
      <AnimatePresence>
        {!mediaSource && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-[#0F0F11]/90 backdrop-blur-3xl z-40 p-12 text-center"
          >
            <div className="w-20 h-20 rounded-3xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-10">
              <Play className="w-8 h-8 text-primary fill-current" />
            </div>
            
            <h2 className="text-3xl font-headline font-bold mb-4 tracking-tight">Welcome to NovaLens</h2>
            <p className="text-white/40 max-w-sm mb-12 text-sm leading-relaxed">
              Start by enabling your camera or upload a video file to begin adding cinematic AI effects.
            </p>
            
            {error && (
              <div className="flex items-center gap-2 px-4 py-2 bg-red-500/10 border border-red-500/20 rounded-full mb-8 text-red-400 text-xs font-bold uppercase tracking-widest">
                <AlertCircle className="w-3.5 h-3.5" />
                {error}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-4">
              <Button 
                onClick={() => onMediaSelect('camera')} 
                disabled={isInitializing}
                size="lg" 
                className="h-14 px-10 bg-primary hover:bg-primary/90 font-bold tracking-widest text-xs rounded-2xl shadow-xl transition-all"
              >
                {isInitializing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Camera className="mr-3 w-5 h-5" />}
                {isInitializing ? 'INITIALIZING...' : 'ENABLE CAMERA'}
              </Button>
              
              <Button 
                onClick={() => fileInputRef.current?.click()}
                variant="outline" 
                size="lg" 
                className="h-14 px-10 border-white/10 hover:bg-white/5 font-bold tracking-widest text-xs rounded-2xl"
              >
                <Upload className="mr-3 w-5 h-5" />
                UPLOAD VIDEO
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
            className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/60 backdrop-blur-md"
          >
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
            <span className="mt-6 text-[10px] font-bold tracking-[0.3em] uppercase text-white/50">Waking up vision engine</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CORNER DECORATIONS */}
      <div className="absolute inset-0 pointer-events-none z-30 p-8 border border-white/[0.03] rounded-3xl" />
    </div>
  );
}
