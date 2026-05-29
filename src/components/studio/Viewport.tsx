import React, { useRef, useEffect, useState } from 'react';
import { Camera, Upload, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Telemetry } from './Telemetry';

interface ViewportProps {
  fps: number;
  latency: number;
  confidence: number;
  isModelLoading: boolean;
}

export function Viewport({ fps, latency, confidence, isModelLoading }: ViewportProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsCameraActive(true);
      }
    } catch (err) {
      console.error("Camera failed", err);
    }
  };

  return (
    <div className="relative w-full h-full bg-black rounded-2xl overflow-hidden border border-studio-edge group shadow-inner">
      {/* 3D R3F Layer Overlay would go here in a production app */}
      <video 
        ref={videoRef}
        autoPlay 
        muted 
        playsInline 
        className="w-full h-full object-cover"
      />
      
      {/* Scanline & Grain Overlay */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03] bg-[url('https://grainy-gradients.vercel.app/noise.svg')]" />
      
      {/* UI Elements */}
      <Telemetry fps={fps} latency={latency} confidence={confidence} />
      
      {!isCameraActive && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-studio-bg/80 backdrop-blur-md z-10 p-8 text-center">
          <div className="w-24 h-24 mb-6 rounded-full bg-primary/10 flex items-center justify-center border border-primary/30 animate-pulse">
            <Layers className="w-12 h-12 text-primary" />
          </div>
          <h2 className="text-3xl font-headline font-bold mb-4 neon-text">NovaLens Engine Standby</h2>
          <p className="text-muted-foreground max-w-md mb-8">Initialize the neural pipeline by enabling your camera or uploading a scene file for real-time VFX injection.</p>
          
          <div className="flex gap-4">
            <Button onClick={startCamera} size="lg" className="bg-primary hover:bg-primary/80 px-8 font-headline font-bold tracking-wide">
              <Camera className="mr-2 w-5 h-5" />
              ENABLE CAMERA
            </Button>
            <Button variant="outline" size="lg" className="border-studio-edge hover:bg-white/5 px-8 font-headline font-bold tracking-wide">
              <Upload className="mr-2 w-5 h-5" />
              UPLOAD SCENE
            </Button>
          </div>
        </div>
      )}

      {isModelLoading && isCameraActive && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
          <span className="text-xs font-headline font-bold tracking-widest uppercase animate-pulse">Synchronizing Neural Weights...</span>
        </div>
      )}

      {/* Viewport Framing */}
      <div className="absolute top-0 left-0 w-20 h-20 border-l-2 border-t-2 border-primary/30 m-4 pointer-events-none" />
      <div className="absolute top-0 right-0 w-20 h-20 border-r-2 border-t-2 border-primary/30 m-4 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-20 h-20 border-l-2 border-b-2 border-primary/30 m-4 pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-20 h-20 border-r-2 border-b-2 border-primary/30 m-4 pointer-events-none" />
    </div>
  );
}
