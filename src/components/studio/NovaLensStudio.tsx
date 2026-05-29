"use client";

import React, { useState } from 'react';
import { Viewport } from './Viewport';
import { Sidebar } from './Sidebar';
import { PromptBar } from './PromptBar';
import { useStudioStore } from '@/hooks/use-studio-store';
import { 
  Sparkles, 
  Video, 
  Camera, 
  Upload, 
  Settings, 
  LayoutDashboard, 
  Play, 
  Square,
  Activity
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TooltipProvider } from '@/components/ui/tooltip';
import { motion, AnimatePresence } from 'framer-motion';

export default function NovaLensStudio() {
  const { state, addEffect, removeEffect, updateEffectParams, setMediaSource, setIsRecording } = useStudioStore();
  const [showInspector, setShowInspector] = useState(true);

  return (
    <TooltipProvider>
      <div className="flex flex-col h-screen w-screen bg-[#0A0A0B] text-[#E1E1E3] overflow-hidden font-body">
        
        {/* CLEAN TOP BAR */}
        <header className="h-16 flex items-center justify-between px-8 border-b border-white/[0.05] bg-[#0F0F11]/50 backdrop-blur-xl z-50">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <span className="font-headline font-bold text-sm tracking-widest uppercase">NovaLens AI</span>
            </div>

            <nav className="flex items-center gap-1 bg-white/5 rounded-full p-1 border border-white/[0.05]">
              <Button variant="ghost" size="sm" className="h-7 text-[10px] font-bold uppercase tracking-widest px-4 hover:bg-white/10">Studio</Button>
              <Button variant="ghost" size="sm" className="h-7 text-[10px] font-bold uppercase tracking-widest px-4 opacity-40 hover:opacity-100">Library</Button>
            </nav>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-6 px-4 py-1.5 bg-white/5 rounded-full border border-white/5 text-[10px] font-medium uppercase tracking-tighter">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                <span className="opacity-40">System</span>
                <span>Ready</span>
              </div>
              <div className="w-px h-4 bg-white/10" />
              <div className="flex items-center gap-2">
                <span className="opacity-40">Engine</span>
                <span>{state.performance.fps} FPS</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => setShowInspector(!showInspector)}
                className={`w-9 h-9 border border-white/5 ${showInspector ? 'bg-white/10 text-primary' : 'text-white/40'}`}
              >
                <LayoutDashboard className="w-4 h-4" />
              </Button>
              
              <Button 
                onClick={() => setIsRecording(!state.isRecording)}
                className={`h-9 font-bold tracking-widest px-6 transition-all rounded-full ${state.isRecording ? 'bg-red-500 hover:bg-red-600' : 'bg-primary hover:bg-primary/90'}`}
              >
                {state.isRecording ? <Square className="w-3.5 h-3.5 mr-2 fill-current" /> : <Play className="w-3.5 h-3.5 mr-2 fill-current" />}
                {state.isRecording ? 'STOP' : 'RECORD'}
              </Button>
            </div>
          </div>
        </header>

        {/* MAIN STUDIO AREA */}
        <main className="flex-1 flex relative overflow-hidden">
          
          {/* CENTER VIEWPORT */}
          <section className="flex-1 flex flex-col min-w-0 bg-black relative">
            <div className="flex-1 p-6">
              <Viewport 
                mediaSource={state.mediaSource}
                videoUrl={state.videoUrl}
                activeEffects={state.activeEffects}
                onMediaSelect={setMediaSource}
              />
            </div>

            {/* FLOATING PROMPT BAR */}
            <div className="absolute bottom-12 left-1/2 -translate-x-1/2 w-full max-w-2xl px-6">
              <PromptBar 
                onEffectGenerated={addEffect} 
              />
            </div>
          </section>

          {/* RIGHT INSPECTOR PANEL */}
          <AnimatePresence>
            {showInspector && (
              <motion.aside 
                initial={{ x: 400, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 400, opacity: 0 }}
                className="w-80 border-l border-white/[0.05] bg-[#0F0F11]/80 backdrop-blur-2xl flex flex-col"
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

        {/* GLOBAL STATUS FOOTER */}
        <footer className="h-10 px-8 border-t border-white/[0.05] bg-[#0A0A0B] flex items-center justify-between text-[10px] text-white/30 font-medium uppercase tracking-widest">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5"><Activity className="w-3 h-3" /> Tracking Active</span>
            <div className="w-1 h-1 rounded-full bg-white/10" />
            <span>Project: Default Studio</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-white/10 hover:text-white/40 cursor-pointer transition-colors">Documentation</span>
            <span className="text-white/10 hover:text-white/40 cursor-pointer transition-colors">Support</span>
          </div>
        </footer>
      </div>
    </TooltipProvider>
  );
}
