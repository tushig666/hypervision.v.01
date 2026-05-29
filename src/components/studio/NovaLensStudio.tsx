"use client";

import React, { useEffect, useState } from 'react';
import { Viewport } from './Viewport';
import { Sidebar } from './Sidebar';
import { Console } from './Console';
import { PromptBar } from './PromptBar';
import { useStudioStore } from '@/hooks/use-studio-store';
import { BrainCircuit, Video, Share2, Download, Zap, Settings, LayoutGrid, Maximize2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export default function NovaLensStudio() {
  const { state, logs, addEffect, removeEffect, toggleEffectVisibility, updateTelemetry, setModelLoading, addLog, setIsRecording } = useStudioStore();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setModelLoading(false);
      addLog("Spatial tracking models stabilized", "info");
      addLog("Neural mesh initialized @ 120Hz", "info");
    }, 3000);

    const telemetryInterval = setInterval(() => {
      const fps = 59 + Math.floor(Math.random() * 3);
      const latency = 8 + Math.floor(Math.random() * 4);
      const confidence = 0.98 + Math.random() * 0.01;
      updateTelemetry(fps, latency, confidence);
    }, 1500);

    return () => {
      clearTimeout(timer);
      clearInterval(telemetryInterval);
    };
  }, [addLog, setModelLoading, updateTelemetry]);

  return (
    <TooltipProvider>
      <div className="flex flex-col h-screen w-screen bg-[#020205] text-white overflow-hidden workstation-grid">
        
        {/* TOP TOOLBAR */}
        <header className="h-14 flex items-center justify-between px-6 glass-panel border-b border-white/5 z-50">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center border border-primary/40 neon-glow">
                <BrainCircuit className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h1 className="text-sm font-headline font-bold tracking-widest text-white/90">NOVALENS<span className="text-secondary ml-1">CORE</span></h1>
                <div className="flex items-center gap-1.5 opacity-40">
                  <div className="w-1 h-1 rounded-full bg-green-400" />
                  <span className="text-[9px] font-code uppercase">Production_v1.4</span>
                </div>
              </div>
            </div>

            <nav className="hidden md:flex items-center gap-1 bg-white/5 rounded-md p-0.5 border border-white/5">
              <Button variant="ghost" size="sm" className="h-7 text-[10px] uppercase tracking-widest font-bold px-3 hover:bg-white/10">Project</Button>
              <Button variant="ghost" size="sm" className="h-7 text-[10px] uppercase tracking-widest font-bold px-3 hover:bg-white/10">Neural</Button>
              <Button variant="ghost" size="sm" className="h-7 text-[10px] uppercase tracking-widest font-bold px-3 hover:bg-white/10">Render</Button>
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden lg:flex items-center gap-6 px-4 py-1.5 bg-white/5 rounded-full border border-white/5">
              <div className="flex flex-col items-center">
                <span className="text-[8px] uppercase tracking-widest opacity-40 font-bold">Sync</span>
                <span className="text-[10px] font-code text-green-400 font-bold">{(state.trackingConfidence * 100).toFixed(1)}%</span>
              </div>
              <div className="w-px h-6 bg-white/10" />
              <div className="flex flex-col items-center">
                <span className="text-[8px] uppercase tracking-widest opacity-40 font-bold">Engine</span>
                <span className="text-[10px] font-code text-primary font-bold">{state.fps} FPS</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" className="w-8 h-8 text-white/40 hover:text-white hover:bg-white/10">
                    <Settings className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Engine Settings</TooltipContent>
              </Tooltip>
              
              <Button 
                onClick={() => setIsRecording(!state.isRecording)}
                className={`h-8 font-headline font-bold tracking-widest transition-all px-4 ${state.isRecording ? 'bg-red-500 hover:bg-red-600 animate-pulse' : 'bg-primary hover:bg-primary/90'}`}
              >
                <Video className="w-3.5 h-3.5 mr-2" />
                {state.isRecording ? 'STOP CAPTURE' : 'REC ENGINE'}
              </Button>
            </div>
          </div>
        </header>

        {/* MAIN WORKSPACE */}
        <main className="flex-1 flex min-h-0 relative">
          
          {/* LEFT SIDEBAR: ASSETS & STACK */}
          <AnimatePresence>
            {isSidebarOpen && (
              <motion.aside 
                initial={{ x: -320, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -320, opacity: 0 }}
                className="w-80 glass-panel border-r border-white/5 flex flex-col z-40"
              >
                <Sidebar 
                  activeEffects={state.activeEffects} 
                  onRemove={removeEffect} 
                  onToggleVisibility={toggleEffectVisibility}
                />
              </motion.aside>
            )}
          </AnimatePresence>

          {/* VIEWPORT AREA */}
          <section className="flex-1 flex flex-col min-w-0 bg-black relative">
            <div className="flex-1 min-h-0 p-4">
              <Viewport 
                fps={state.fps} 
                latency={state.latency} 
                confidence={state.trackingConfidence} 
                isModelLoading={state.isModelLoading}
              />
            </div>
            
            {/* BOTTOM CONSOLE PANEL */}
            <div className="h-64 px-4 pb-4 flex gap-4">
              <div className="flex-1">
                <Console logs={logs} />
              </div>
              <div className="w-80 glass-panel rounded-xl flex flex-col items-center justify-center p-6 text-center group border border-white/5">
                <div className="relative mb-6">
                  <div className="absolute inset-0 bg-secondary blur-2xl opacity-20 group-hover:opacity-40 transition-opacity" />
                  <div className="relative w-16 h-16 rounded-2xl bg-secondary/10 border border-secondary/30 flex items-center justify-center">
                    <Download className="w-8 h-8 text-secondary" />
                  </div>
                </div>
                <h3 className="text-xs uppercase tracking-[0.2em] font-headline font-bold mb-2">Export Protocol</h3>
                <p className="text-[10px] text-white/40 leading-relaxed max-w-[180px] mb-6">Compress composition into neural-optimized cinematic metadata.</p>
                <Button variant="secondary" className="w-full h-10 font-headline font-bold tracking-widest text-[10px]">
                  INITIATE RENDER
                </Button>
              </div>
            </div>
          </section>

          {/* VIEWPORT CONTROLS OVERLAY */}
          <div className="absolute top-6 left-6 flex items-center gap-2 pointer-events-none z-30">
            <Button 
              size="icon" 
              variant="ghost" 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="w-8 h-8 pointer-events-auto bg-black/40 backdrop-blur-md border border-white/10 hover:bg-primary/20"
            >
              <LayoutGrid className="w-4 h-4" />
            </Button>
          </div>
        </main>

        {/* PROMPT FOOTER */}
        <footer className="h-24 glass-panel border-t border-white/5 flex items-center justify-center px-8 z-50">
          <div className="w-full max-w-4xl relative">
            <PromptBar 
              onEffectGenerated={addEffect} 
              onLoading={(loading) => loading && addLog("Parsing cinematic intent...", "ai")}
            />
            <div className="absolute -bottom-6 left-0 right-0 flex justify-center items-center gap-4 opacity-30 text-[9px] font-code uppercase tracking-widest">
              <span className="flex items-center gap-1.5"><ShieldCheck className="w-3 h-3" /> Secure Pipeline</span>
              <div className="w-1 h-1 rounded-full bg-white/20" />
              <span className="flex items-center gap-1.5"><Zap className="w-3 h-3" /> Low Latency Mode</span>
            </div>
          </div>
        </footer>

        {/* Global FX Overlay */}
        <div className="fixed inset-0 pointer-events-none z-[100] border-[16px] border-primary/5 rounded-none mix-blend-screen" />
      </div>
    </TooltipProvider>
  );
}