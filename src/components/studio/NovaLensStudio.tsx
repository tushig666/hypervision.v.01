"use client";

import React, { useEffect } from 'react';
import { Viewport } from './Viewport';
import { Sidebar } from './Sidebar';
import { Console } from './Console';
import { PromptBar } from './PromptBar';
import { useStudioStore } from '@/hooks/use-studio-store';
import { BrainCircuit, Video, Share2, Download, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NovaLensStudio() {
  const { state, logs, addEffect, removeEffect, updateTelemetry, setModelLoading, addLog } = useStudioStore();

  useEffect(() => {
    // Simulated initial engine boot
    const timer = setTimeout(() => {
      setModelLoading(false);
      addLog("Neural processing units initialized", "info");
      addLog("Spatial tracking models loaded (VGG16-MediaPipe)", "info");
      addLog("NovaLens Engine v1.0.4 [BUILD_PRODUCTION] ready", "info");
    }, 2500);

    // Simulated telemetry updates
    const telemetryInterval = setInterval(() => {
      const fps = 58 + Math.floor(Math.random() * 5);
      const latency = 12 + Math.floor(Math.random() * 8);
      const confidence = 0.94 + Math.random() * 0.05;
      updateTelemetry(fps, latency, confidence);
    }, 1000);

    return () => {
      clearTimeout(timer);
      clearInterval(telemetryInterval);
    };
  }, [addLog, setModelLoading, updateTelemetry]);

  return (
    <div className="flex flex-col h-screen w-screen bg-[#0F1117] text-white overflow-hidden p-6 gap-6">
      {/* HEADER SECTION */}
      <header className="flex justify-between items-center px-4 animate-in fade-in slide-in-from-top-4 duration-700">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="absolute inset-0 bg-primary blur-lg opacity-30 rounded-full animate-pulse"></div>
            <div className="relative w-12 h-12 glass rounded-xl flex items-center justify-center border-primary/50 border-2">
              <BrainCircuit className="w-8 h-8 text-primary" />
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-headline font-bold tracking-tighter neon-text flex items-center gap-2">
              NOVALENS <span className="text-secondary">AI</span>
              <span className="text-[10px] font-code px-2 py-0.5 bg-primary/20 rounded-full text-primary border border-primary/30 uppercase tracking-widest">PRO</span>
            </h1>
            <div className="flex items-center gap-3">
              <span className="text-[10px] text-muted-foreground uppercase font-headline font-bold tracking-widest">Production Studio</span>
              <div className="w-1 h-1 rounded-full bg-muted-foreground"></div>
              <span className="text-[10px] text-muted-foreground uppercase font-headline font-bold tracking-widest">Build 2024.12.0</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" className="glass border-studio-edge hover:bg-white/5 font-headline font-bold tracking-wide">
            <Share2 className="w-4 h-4 mr-2" />
            COLLABORATE
          </Button>
          <Button className="bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-400 text-white font-headline font-bold tracking-wide px-6 shadow-lg shadow-red-900/20">
            <Video className="w-4 h-4 mr-2" />
            START RECORDING
          </Button>
        </div>
      </header>

      {/* MAIN WORKSPACE */}
      <main className="flex-1 flex gap-6 min-h-0">
        <div className="flex-1 flex flex-col gap-6 min-w-0">
          <div className="flex-1 min-h-0">
            <Viewport 
              fps={state.fps} 
              latency={state.latency} 
              confidence={state.trackingConfidence} 
              isModelLoading={state.isModelLoading}
            />
          </div>
          
          <div className="h-72 flex gap-6 animate-in slide-in-from-bottom-8 duration-700 delay-200">
            <div className="flex-1">
              <Console logs={logs} />
            </div>
            <div className="w-[30%] glass rounded-xl border border-studio-edge p-6 flex flex-col justify-center items-center text-center group overflow-hidden relative">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              <div className="relative">
                <div className="w-16 h-16 rounded-full bg-secondary/10 flex items-center justify-center border border-secondary/30 mb-4 animate-bounce">
                  <Download className="w-8 h-8 text-secondary" />
                </div>
                <h3 className="font-headline font-bold text-lg mb-2 uppercase tracking-wide">Project Export</h3>
                <p className="text-xs text-muted-foreground mb-6 uppercase tracking-widest font-medium">Ready for high-fidelity rendering</p>
                <Button variant="secondary" className="w-full font-headline font-bold tracking-widest py-6 shadow-xl shadow-secondary/10">
                  EXPORT COMPOSITION
                </Button>
              </div>
            </div>
          </div>
        </div>

        <aside className="h-full flex flex-col gap-6">
          <Sidebar activeEffects={state.activeEffects} onRemove={removeEffect} />
          <div className="glass p-5 rounded-xl border border-studio-edge flex-1 flex flex-col items-center justify-center text-center space-y-4">
             <div className="relative">
                <Zap className="w-10 h-10 text-yellow-400 fill-yellow-400/20 animate-pulse" />
                <div className="absolute inset-0 bg-yellow-400/20 blur-xl rounded-full scale-150 animate-pulse"></div>
             </div>
             <div>
                <h4 className="font-headline font-bold text-sm text-white uppercase tracking-widest mb-1">Kinetic Sync</h4>
                <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-tighter leading-tight max-w-[120px]">Real-time physics engine active and ready</p>
             </div>
          </div>
        </aside>
      </main>

      {/* BOTTOM PROMPT BAR */}
      <footer className="h-20 flex items-center px-4 animate-in slide-in-from-bottom-4 duration-500 delay-300">
        <div className="max-w-4xl w-full mx-auto">
          <PromptBar 
            onEffectGenerated={addEffect} 
            onLoading={(loading) => loading && addLog("Parsing natural language intent...", "ai")}
          />
        </div>
      </footer>

      {/* Background Decorative Grid */}
      <div className="fixed inset-0 pointer-events-none -z-10 opacity-10" 
           style={{ 
             backgroundImage: `linear-gradient(rgba(71, 122, 255, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(71, 122, 255, 0.1) 1px, transparent 1px)`,
             backgroundSize: '40px 40px'
           }} />
    </div>
  );
}
