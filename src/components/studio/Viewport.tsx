"use client";

import React, { useRef, useState, useEffect } from 'react';
import { Camera, Upload, Layers, Maximize2, Crosshair, Cpu, Radio, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Canvas } from '@react-three/fiber';
import { PerspectiveCamera, Environment, Stars } from '@react-three/drei';
import { VFXScene } from './VFXScene';
import { useStudioStore } from '@/hooks/use-studio-store';
import { motion, AnimatePresence } from 'framer-motion';

interface ViewportProps {
  fps: number;
  latency: number;
  confidence: number;
  isModelLoading: boolean;
}

export function Viewport({ fps, latency, confidence, isModelLoading }: ViewportProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const { state, addLog } = useStudioStore();

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 1920, height: 1080, frameRate: { ideal: 60 } } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsCameraActive(true);
        addLog("Optical feed synchronized", "info");
      }
    } catch (err) {
      console.error("Camera failed", err);
      addLog("Failed to initialize optical sensor", "error");
    }
  };

  return (
    <div className="relative w-full h-full bg-[#050508] rounded-2xl overflow-hidden border border-white/5 group shadow-[inset_0_0_100px_rgba(0,0,0,0.8)]">
      
      {/* 3D RENDERING LAYER */}
      <div className="absolute inset-0 z-10">
        <Canvas shadows gl={{ antialias: true, alpha: true }}>
          <PerspectiveCamera makeDefault position={[0, 0, 5]} fov={50} />
          <VFXScene effects={state.activeEffects} />
          <Environment preset="night" />
          <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
        </Canvas>
      </div>

      {/* VIDEO BACKGROUND LAYER */}
      <video 
        ref={videoRef}
        autoPlay 
        muted 
        playsInline 
        className="absolute inset-0 w-full h-full object-cover opacity-80 z-0 grayscale-[20%] contrast-[110%]"
      />
      
      {/* CRT / NEURAL OVERLAY EFFECTS */}
      <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.05] bg-[url('https://grainy-gradients.vercel.app/noise.svg')] mix-blend-overlay" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
        
        {/* SCANLINE EFFECT */}
        <div className="absolute inset-0 opacity-[0.02] bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]" />
      </div>

      {/* ENGINE HUD */}
      <div className="absolute inset-0 z-30 pointer-events-none p-6">
        <div className="flex flex-col gap-4">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-4 glass-panel px-4 py-2.5 rounded-lg border-l-4 border-l-primary"
          >
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
              <Cpu className="w-4 h-4 text-primary" />
            </div>
            <div className="flex flex-col">
              <span className="text-[9px] uppercase font-bold tracking-[0.2em] text-white/40 font-headline">Neural Latency</span>
              <span className="text-sm font-code font-bold">{latency} <span className="text-[10px] font-normal opacity-50">ms</span></span>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="flex items-center gap-4 glass-panel px-4 py-2.5 rounded-lg border-l-4 border-l-secondary"
          >
            <div className="w-8 h-8 rounded-full bg-secondary/20 flex items-center justify-center">
              <Radio className="w-4 h-4 text-secondary" />
            </div>
            <div className="flex flex-col">
              <span className="text-[9px] uppercase font-bold tracking-[0.2em] text-white/40 font-headline">Spatial Tracking</span>
              <span className="text-sm font-code font-bold">{(confidence * 100).toFixed(1)}<span className="text-[10px] font-normal opacity-50">%</span></span>
            </div>
          </motion.div>
        </div>

        {/* CENTER RETICLE */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-20 group-hover:opacity-40 transition-opacity">
          <Crosshair className="w-12 h-12 text-primary" />
        </div>

        {/* VIEWPORT CORNERS */}
        <div className="absolute top-6 right-6 flex items-center gap-3">
          <div className="px-3 py-1 bg-black/40 backdrop-blur-md rounded border border-white/10 flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            <span className="text-[9px] font-code uppercase tracking-widest font-bold">Live_Feed_01</span>
          </div>
          <Button variant="ghost" size="icon" className="w-8 h-8 pointer-events-auto bg-black/40 hover:bg-white/10 border border-white/10">
            <Maximize2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <AnimatePresence>
        {!isCameraActive && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-[#050508]/90 backdrop-blur-xl z-40 p-12 text-center"
          >
            <div className="relative mb-10">
              <div className="absolute inset-0 bg-primary blur-[80px] opacity-20 animate-pulse" />
              <div className="relative w-24 h-24 rounded-[2rem] bg-primary/10 flex items-center justify-center border border-primary/30 rotate-12 group-hover:rotate-0 transition-transform duration-700">
                <Layers className="w-10 h-10 text-primary" />
              </div>
            </div>
            <h2 className="text-3xl font-headline font-bold mb-4 tracking-tighter uppercase neon-text">Engine Standby</h2>
            <p className="text-white/40 max-w-sm mb-10 text-xs leading-relaxed uppercase tracking-widest font-medium">Initialize the optical neural pipeline to begin real-time VFX injection.</p>
            
            <div className="flex gap-4">
              <Button onClick={startCamera} size="lg" className="h-14 px-10 bg-primary hover:bg-primary/90 font-headline font-bold tracking-[0.2em] neon-glow">
                <Camera className="mr-3 w-5 h-5" />
                BOOT SENSORS
              </Button>
              <Button variant="outline" size="lg" className="h-14 px-10 border-white/10 hover:bg-white/5 font-headline font-bold tracking-[0.2em] uppercase">
                <Upload className="mr-3 w-5 h-5" />
                OPEN ARCHIVE
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isModelLoading && isCameraActive && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm"
          >
            <div className="relative">
              <div className="w-16 h-16 border-2 border-primary/20 rounded-full" />
              <div className="absolute inset-0 w-16 h-16 border-t-2 border-primary rounded-full animate-spin" />
            </div>
            <span className="mt-6 text-[10px] font-headline font-bold tracking-[0.3em] uppercase text-primary animate-pulse">Syncing Neural Weights</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* VIEWPORT FRAME */}
      <div className="absolute inset-0 pointer-events-none z-30">
        <div className="absolute top-0 left-0 w-32 h-32 border-l border-t border-white/10 m-4" />
        <div className="absolute top-0 right-0 w-32 h-32 border-r border-t border-white/10 m-4" />
        <div className="absolute bottom-0 left-0 w-32 h-32 border-l border-b border-white/10 m-4" />
        <div className="absolute bottom-0 right-0 w-32 h-32 border-r border-b border-white/10 m-4" />
      </div>
    </div>
  );
}