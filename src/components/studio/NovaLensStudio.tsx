
"use client";

import React, { useState } from 'react';
import { Viewport } from './Viewport';
import { Sidebar } from './Sidebar';
import { PromptBar } from './PromptBar';
import { Console } from './Console';
import { Telemetry } from './Telemetry';
import { useStudioStore, useStudioActions } from '@/hooks/use-studio-store';
import { 
  Sparkles, 
  LayoutDashboard, 
  Play, 
  Square,
  Activity,
  Cpu,
  Terminal as TerminalIcon,
  Globe
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TooltipProvider } from '@/components/ui/tooltip';
import { motion, AnimatePresence } from 'framer-motion';

export default function NovaLensStudio() {
  const { state, logs } = useStudioStore();
  const { 
    addEffect, 
    removeEffect, 
    updateEffectParams, 
    setMediaSource, 
    setIsRecording,
    setDebugMode 
  } = useStudioActions();
  
  const [showInspector, setShowInspector] = useState(true);
  const [showConsole, setShowConsole] = useState(false);

  const avgConfidence = Object.values(state.anchors).reduce((acc, a) => acc + a.confidence, 0) / (Object.keys(state.anchors).length || 1);

  return (
    <TooltipProvider>
      <div className="flex flex-col h-screen w-screen bg-[#0A0A0B] text-[#E1E1E3] overflow-hidden font-body">
        
        {/* TOP NAVIGATION */}
        <header className="h-20 flex items-center justify-between px-10 border-b border-white/[0.05] bg-[#0F0F11]/90 backdrop-blur-2xl z-[100]">
          <div className="flex items-center gap-10">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-[0_0_20px_rgba(71,122,255,0.4)]">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div className="flex flex-col">
                <span className="font-headline font-bold text-sm tracking-[0.2em] uppercase text-white">NovaLens AI</span>
                <span className="text-[9px] font-bold text-white/30 tracking-[0.1em] uppercase">Phase 9 World Engine</span>
              </div>
            </div>

            <nav className="hidden xl:flex items-center gap-2 bg-white/5 rounded-2xl p-1 border border-white/5">
              <Button variant="ghost" size="sm" className="h-9 text-[10px] font-bold uppercase tracking-widest px-6 hover:bg-white/10 bg-white/10 rounded-xl">Studio</Button>
              <Button variant="ghost" size="sm" className="h-9 text-[10px] font-bold uppercase tracking-widest px-6 opacity-40 hover:opacity-100 transition-all rounded-xl">Gallery</Button>
            </nav>
          </div>

          <div className="flex items-center gap-8">
            <div className="hidden lg:flex items-center gap-8 px-6 py-2 bg-white/5 rounded-2xl border border-white/5 text-[9px] font-bold uppercase tracking-widest">
              <div className="flex items-center gap-3">
                <Globe className="w-3 h-3 text-secondary animate-pulse" />
                <span className="text-white/40">Spatial Sync:</span>
                <span className="text-white/80">{state.sceneGraph.surfaces.length > 0 ? 'Active' : 'Scanning'}</span>
              </div>
              <div className="w-px h-4 bg-white/10" />
              <div className="flex items-center gap-3">
                <Cpu className="w-3 h-3 text-primary" />
                <span className="text-white/40">Latency:</span>
                <span className="text-white/80">{state.performance.latency}ms</span>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => setShowConsole(!showConsole)}
                className={`w-11 h-11 border border-white/5 transition-all rounded-xl ${showConsole ? 'bg-white/10 text-secondary' : 'text-white/40 hover:bg-white/5'}`}
              >
                <TerminalIcon className="w-5 h-5" />
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => setShowInspector(!showInspector)}
                className={`w-11 h-11 border border-white/5 transition-all rounded-xl ${showInspector ? 'bg-white/10 text-primary' : 'text-white/40 hover:bg-white/5'}`}
              >
                <LayoutDashboard className="w-5 h-5" />
              </Button>
              
              <Button 
                onClick={() => setIsRecording(!state.isRecording)}
                className={`h-11 font-bold tracking-[0.2em] px-8 transition-all rounded-2xl shadow-xl ${state.isRecording ? 'bg-red-500 hover:bg-red-600' : 'bg-primary hover:bg-primary/90'}`}
              >
                {state.isRecording ? <Square className="w-4 h-4 mr-3 fill-current" /> : <Play className="w-4 h-4 mr-3 fill-current" />}
                {state.isRecording ? 'STOP' : 'EXPORT'}
              </Button>
            </div>
          </div>
        </header>

        {/* STUDIO WORKSPACE */}
        <main className="flex-1 flex relative overflow-hidden bg-[#050508]">
          
          {/* VIEWPORT SECTION */}
          <section className="flex-1 flex flex-col min-w-0 relative">
            <div className="flex-1 p-8 lg:p-12 pb-40">
              <Viewport 
                mediaSource={state.mediaSource}
                videoUrl={state.videoUrl}
                activeEffects={state.activeEffects}
                anchors={state.anchors}
                debugMode={state.debugMode}
                onMediaSelect={setMediaSource}
                onToggleDebug={() => setDebugMode(!state.debugMode)}
              />
              {state.mediaSource && (
                <Telemetry 
                  fps={state.performance.fps} 
                  latency={state.performance.latency} 
                  confidence={avgConfidence}
                  detectionsCount={state.detections.length}
                />
              )}
            </div>

            {/* FLOATING PROMPT INPUT */}
            <div className="absolute bottom-10 left-1/2 -translate-x-1/2 w-full max-w-3xl px-8 z-50">
              <PromptBar 
                onEffectGenerated={addEffect} 
              />
            </div>
          </section>

          {/* LEFT CONSOLE PANEL */}
          <AnimatePresence>
            {showConsole && (
              <motion.aside 
                initial={{ x: -400, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -400, opacity: 0 }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="absolute left-0 top-0 bottom-0 w-80 border-r border-white/[0.05] bg-[#0F0F11]/95 backdrop-blur-3xl flex flex-col z-[60]"
              >
                <Console logs={logs} />
              </motion.aside>
            )}
          </AnimatePresence>

          {/* RIGHT CONTROL PANEL */}
          <AnimatePresence>
            {showInspector && (
              <motion.aside 
                initial={{ x: 400, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 400, opacity: 0 }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="w-96 border-l border-white/[0.05] bg-[#0F0F11]/95 backdrop-blur-3xl flex flex-col z-[60]"
              >
                <Sidebar 
                  activeEffects={state.activeEffects} 
                  onRemove={removeEffect} 
                  onUpdateParams={updateEffectParams}
                />
              </motion.aside>
            )}
          </AnimatePresence>
        </main>

        {/* SYSTEM STATUS BAR */}
        <footer className="h-12 px-10 border-t border-white/[0.05] bg-[#0A0A0B] flex items-center justify-between text-[9px] text-white/30 font-bold uppercase tracking-[0.3em] z-[100]">
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-3"><Activity className="w-3 h-3 text-primary" /> World Core: V9.0.0 (Spatial Mapping Active)</span>
            <div className="w-1.5 h-1.5 rounded-full bg-white/10" />
            <span>Surfaces: {state.sceneGraph.surfaces.length}</span>
            <div className="w-1.5 h-1.5 rounded-full bg-white/10" />
            <span>Active Buffers: {state.activeEffects.length}</span>
          </div>
          <div className="flex items-center gap-8">
            <span className="text-white/20">Coordinate System: Persistent World-Space</span>
            <span className="hover:text-white/60 cursor-pointer transition-colors">Documentation</span>
          </div>
        </footer>
      </div>
    </TooltipProvider>
  );
}
