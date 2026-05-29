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
  const simulatorIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (simulatorIntervalRef.current) {
        clearInterval(simulatorIntervalRef.current);
      }
    };
  }, []);

  const setupSimulatedStream = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (simulatorIntervalRef.current) clearInterval(simulatorIntervalRef.current);

    let frameCount = 0;
    simulatorIntervalRef.current = setInterval(() => {
      frameCount++;
      // Deep space atmospheric background
      ctx.fillStyle = '#060713';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Futuristic grid matrix
      ctx.strokeStyle = 'rgba(71, 122, 255, 0.08)';
      ctx.lineWidth = 1;
      for (let y = 0; y < canvas.height; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }
      for (let x = 0; x < canvas.width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }

      // Cybernetic telemetry rings
      const time = frameCount * 0.03;
      ctx.strokeStyle = 'rgba(0, 191, 255, 0.15)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height / 2, 140 + Math.sin(time) * 15, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(71, 122, 255, 0.3)';
      ctx.setLineDash([5, 15]);
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height / 2, 200 + Math.cos(time * 0.5) * 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Dynamic human silhouette simulation anchor point
      ctx.fillStyle = 'rgba(71, 122, 255, 0.2)';
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height / 2 - 40, 45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(canvas.width / 2 - 60, canvas.height / 2 + 20, 120, 160);

      // System watermark text
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.font = 'bold 12px monospace';
      ctx.fillText("NOVALENS NEURAL VIDEO LOOPBACK OVERLAY", 40, 50);
      ctx.font = '10px monospace';
      ctx.fillText(`STREAM STATUS: OPTICAL_SIMULATION_ACTIVE`, 40, 75);
      ctx.fillText(`FRAME CYCLE: ${frameCount}`, 40, 95);
      ctx.fillText(`VFX ANCHOR REPLICATORS: DEPLOYED`, 40, 115);
    }, 1000 / 30);

    // Capture canvas stream at 30fps
    const stream = (canvas as any).captureStream ? (canvas as any).captureStream(30) : null;
    if (stream && videoRef.current) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(e => console.log("Stream play error:", e));
      setIsCameraActive(true);
      addLog("Neural matrix video simulator initialized successfully", "info");
    } else {
      setIsCameraActive(true);
      addLog("Camera blocked. Interface activated in offline testing mode.", "warn");
    }
  };

  const startCamera = async () => {
    addLog("Initiating optical hardware handshake...", "info");
    
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      addLog("MediaDevices API not supported on this browser context. Falling back to simulator.", "warn");
      setupSimulatedStream();
      return;
    }

    try {
      // High quality adaptive constraint selection
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          width: { ideal: 1280, max: 1920 }, 
          height: { ideal: 720, max: 1080 },
          frameRate: { ideal: 30 }
        } 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(e => console.log("Video playback exception:", e));
        setIsCameraActive(true);
        addLog("Optical sensor synchronized at high fidelity", "info");
      }
    } catch (err) {
      console.warn("Primary camera hardware constraints rejected, attempting secondary generic fallback...", err);
      try {
        const genericStream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoRef.current) {
          videoRef.current.srcObject = genericStream;
          videoRef.current.play().catch(e => console.log("Video playback exception:", e));
          setIsCameraActive(true);
          addLog("Optical sensor connected using generic legacy protocol", "info");
        }
      } catch (fallbackErr) {
        addLog("Webcam access denied or unavailable. Booting cinematic telemetry loopback instead.", "warn");
        setupSimulatedStream();
      }
    }
  };

  const handleOpenArchive = () => {
    addLog("Accessing local visual archives...", "info");
    setupSimulatedStream();
  };

  return (
    <div className="relative w-full h-full bg-[#050508] rounded-2xl overflow-hidden border border-white/5 group shadow-[inset_0_0_100px_rgba(0,0,0,0.8)]">
      
      {/* 3D RENDERING LAYER */}
      <div className="absolute inset-0 z-10 pointer-events-none">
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
        className="absolute inset-0 w-full h-full object-cover opacity-70 z-0 grayscale-[10%] contrast-[115%]"
      />
      
      {/* CRT / NEURAL OVERLAY EFFECTS */}
      <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.04] bg-[url('https://grainy-gradients.vercel.app/noise.svg')] mix-blend-overlay" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />
        
        {/* HARDWARE SCANLINE INTERLACE */}
        <div className="absolute inset-0 opacity-[0.03] bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.05),rgba(0,255,0,0.02),rgba(0,0,255,0.05))] bg-[length:100%_3px,4px_100%]" />
      </div>

      {/* ENGINE HUD */}
      <div className="absolute inset-0 z-30 pointer-events-none p-6">
        <div className="flex flex-col gap-3">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-4 bg-black/40 backdrop-blur-md border border-white/5 px-4 py-2.5 rounded-lg border-l-4 border-l-primary w-48"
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
            className="flex items-center gap-4 bg-black/40 backdrop-blur-md border border-white/5 px-4 py-2.5 rounded-lg border-l-4 border-l-secondary w-48"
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

        {/* CENTER CALIBRATION TARGET */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-20 group-hover:opacity-50 transition-all duration-500 scale-90 group-hover:scale-100">
          <Crosshair className="w-14 h-14 text-primary" />
        </div>

        {/* VIEWPORT HEADER STATS */}
        <div className="absolute top-6 right-6 flex items-center gap-3">
          <div className="px-3 py-1 bg-black/50 backdrop-blur-md rounded border border-white/10 flex items-center gap-2">
            <div className={`w-1.5 h-1.5 rounded-full ${isCameraActive ? 'bg-green-400 animate-pulse' : 'bg-yellow-500'}`} />
            <span className="text-[9px] font-code uppercase tracking-widest font-bold">
              {isCameraActive ? 'Live_Feed_Active' : 'Pipeline_Standby'}
            </span>
          </div>
          <Button variant="ghost" size="icon" className="w-8 h-8 pointer-events-auto bg-black/40 hover:bg-white/10 border border-white/10 text-white/80">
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
            className="absolute inset-0 flex flex-col items-center justify-center bg-[#030307]/95 backdrop-blur-2xl z-40 p-12 text-center"
          >
            <div className="relative mb-8">
              <div className="absolute inset-0 bg-primary blur-[60px] opacity-25 animate-pulse" />
              <div className="relative w-20 h-20 rounded-[1.75rem] bg-primary/10 flex items-center justify-center border border-primary/30 transform rotate-6 group-hover:rotate-0 transition-all duration-700">
                <Layers className="w-9 h-9 text-primary" />
              </div>
            </div>
            <h2 className="text-2xl font-headline font-bold mb-3 tracking-widest uppercase text-white neon-text">Neural Engine Standby</h2>
            <p className="text-white/40 max-w-sm mb-8 text-[10px] leading-relaxed uppercase tracking-widest font-medium">
              Synchronize your webcam stream or activate visual emulation layers to inject live generative VFX presets.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <Button onClick={startCamera} size="lg" className="h-12 px-8 bg-primary hover:bg-primary/90 font-headline font-bold tracking-[0.2em] text-xs text-white rounded-xl shadow-[0_0_20px_rgba(71,122,255,0.3)] transition-all">
                <Camera className="mr-2.5 w-4 h-4" />
                BOOT CORE SENSORS
              </Button>
              <Button onClick={handleOpenArchive} variant="outline" size="lg" className="h-12 px-8 border-white/10 hover:bg-white/5 font-headline font-bold tracking-[0.2em] text-xs uppercase text-white/80 rounded-xl">
                <Upload className="mr-2.5 w-4 h-4" />
                EMULATION FEED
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
            className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/70 backdrop-blur-md"
          >
            <div className="relative">
              <div className="w-14 h-14 border-2 border-primary/10 rounded-full" />
              <div className="absolute inset-0 w-14 h-14 border-t-2 border-primary rounded-full animate-spin" />
            </div>
            <span className="mt-5 text-[9px] font-headline font-bold tracking-[0.3em] uppercase text-primary animate-pulse">Calibrating Spatial Tracking Coordinates</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* VIEWPORT BOUNDARY FRAME CHROMIUM LINES */}
      <div className="absolute inset-0 pointer-events-none z-30">
        <div className="absolute top-0 left-0 w-16 h-16 border-l-2 border-t-2 border-white/10 m-4" />
        <div className="absolute top-0 right-0 w-16 h-16 border-r-2 border-t-2 border-white/10 m-4" />
        <div className="absolute bottom-0 left-0 w-16 h-16 border-l-2 border-b-2 border-white/10 m-4" />
        <div className="absolute bottom-0 right-0 w-16 h-16 border-r-2 border-b-2 border-white/10 m-4" />
      </div>
    </div>
  );
}
