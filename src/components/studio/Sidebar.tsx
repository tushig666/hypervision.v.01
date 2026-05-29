import React from 'react';
import { Layers, Trash2, Eye, EyeOff, Sliders, Activity, Info, ChevronRight } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { VFXEffect } from '@/engine/types';
import { motion, AnimatePresence } from 'framer-motion';

interface SidebarProps {
  activeEffects: VFXEffect[];
  onRemove: (id: string) => void;
  onToggleVisibility: (id: string) => void;
}

export function Sidebar({ activeEffects, onRemove, onToggleVisibility }: SidebarProps) {
  return (
    <div className="h-full flex flex-col bg-black/20">
      <div className="p-5 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Layers className="w-4 h-4 text-primary" />
          <h3 className="text-[10px] uppercase font-headline font-bold tracking-[0.2em] text-white/80">Effect Stack</h3>
        </div>
        <span className="text-[9px] font-code bg-primary/10 text-primary px-2 py-0.5 rounded border border-primary/20">{activeEffects.length}</span>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-3">
          <AnimatePresence initial={false}>
            {activeEffects.map((effect) => (
              <motion.div 
                key={effect.id}
                layout
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={`relative group rounded-xl border transition-all duration-300 ${effect.active ? 'bg-white/[0.03] border-white/5 hover:border-primary/30' : 'bg-white/[0.01] border-white/[0.02] opacity-50'}`}
              >
                <div className="p-4">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center gap-2">
                        <div className={`w-1.5 h-1.5 rounded-full ${effect.active ? 'bg-primary shadow-[0_0_8px_rgba(71,122,255,0.8)]' : 'bg-white/20'}`} />
                        <h4 className="text-xs font-headline font-bold text-white/90 truncate max-w-[140px] uppercase tracking-wider">{effect.name}</h4>
                      </div>
                      <div className="flex gap-2">
                        <span className="text-[8px] font-code uppercase px-1.5 py-0.5 bg-white/5 rounded text-white/40">{effect.type}</span>
                        <span className="text-[8px] font-code uppercase px-1.5 py-0.5 bg-primary/10 rounded text-primary border border-primary/10">@{effect.anchor}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => onToggleVisibility(effect.id)}
                        className="w-7 h-7 hover:bg-white/10"
                      >
                        {effect.active ? <Eye className="w-3.5 h-3.5 text-primary" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => onRemove(effect.id)}
                        className="w-7 h-7 hover:bg-destructive/20 hover:text-destructive"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[8px] uppercase tracking-[0.1em] font-bold text-white/30">
                      <span className="flex items-center gap-1"><Activity className="w-3 h-3" /> Intensity</span>
                      <span className="text-primary">{effect.active ? '88%' : '0%'}</span>
                    </div>
                    <div className="h-1 bg-white/5 rounded-full overflow-hidden relative">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: effect.active ? '88%' : '0%' }}
                        className="h-full bg-primary relative shadow-[0_0_10px_rgba(71,122,255,0.5)]"
                      />
                    </div>
                    
                    <div className="flex flex-wrap gap-1 mt-2">
                      {effect.material.slice(0, 3).map(tag => (
                        <span key={tag} className="text-[7px] uppercase font-bold px-1.5 py-0.5 bg-white/5 rounded-full text-white/30 border border-white/5">{tag}</span>
                      ))}
                    </div>
                  </div>
                </div>
                
                {effect.active && (
                  <div className="h-px w-full bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
                )}
              </motion.div>
            ))}
          </AnimatePresence>

          {activeEffects.length === 0 && (
            <div className="flex flex-col items-center justify-center py-24 text-center px-8">
              <div className="w-12 h-12 rounded-full border border-dashed border-white/10 flex items-center justify-center mb-4">
                <Layers className="w-5 h-5 text-white/10" />
              </div>
              <p className="text-[10px] uppercase font-headline font-bold tracking-[0.2em] text-white/20">Awaiting injection sequence</p>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-5 border-t border-white/5 flex flex-col gap-3">
        <Button variant="outline" className="h-10 border-white/5 bg-white/[0.02] text-[10px] font-headline font-bold tracking-widest uppercase hover:bg-white/5">
          <Sliders className="w-3.5 h-3.5 mr-2" />
          Global Parameters
        </Button>
        <div className="flex items-center gap-3 px-3 py-2 bg-white/5 rounded-lg border border-white/5">
          <Info className="w-3.5 h-3.5 text-primary" />
          <p className="text-[9px] text-white/40 uppercase tracking-tighter leading-tight font-medium">Neural core operating within nominal thermal limits.</p>
        </div>
      </div>
    </div>
  );
}