import React from 'react';
import { Layers, Trash2, Sliders, Palette, Zap, Maximize } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { VFXEffect } from '@/engine/types';
import { motion, AnimatePresence } from 'framer-motion';

interface SidebarProps {
  activeEffects: VFXEffect[];
  onRemove: (id: string) => void;
  onUpdateParams: (id: string, params: Partial<VFXEffect['params']>) => void;
}

export function Sidebar({ activeEffects, onRemove, onUpdateParams }: SidebarProps) {
  const colorPresets = [
    { name: 'Royal Blue', hex: '#477AFF' },
    { name: 'Cyber Cyan', hex: '#00BFFF' },
    { name: 'Plasma Red', hex: '#ff4d4d' },
    { name: 'Solar Gold', hex: '#FFD700' },
    { name: 'Acid Green', hex: '#2ECC71' },
    { name: 'Vapor Pink', hex: '#FF71CE' },
    { name: 'Stellar White', hex: '#E1E1E3' }
  ];

  return (
    <div className="h-full flex flex-col">
      <div className="p-6 border-b border-white/[0.05] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Layers className="w-4 h-4 text-primary" />
          <h3 className="text-xs font-bold uppercase tracking-widest">Active Effects</h3>
        </div>
        <span className="text-[10px] font-bold bg-white/5 px-2.5 py-1 rounded-full text-white/40">{activeEffects.length}</span>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-6 space-y-4">
          <AnimatePresence initial={false}>
            {activeEffects.map((effect) => (
              <motion.div 
                key={effect.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.05] hover:border-white/10 transition-all group"
              >
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider mb-1">{effect.name}</h4>
                    <span className="text-[9px] font-medium text-white/30 uppercase tracking-tighter">Anchored to {effect.anchor}</span>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => onRemove(effect.id)}
                    className="w-8 h-8 rounded-full hover:bg-red-500/10 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>

                <div className="space-y-6">
                  {/* MANUAL SCALE SLIDER */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[9px] uppercase font-bold text-white/20">
                      <span className="flex items-center gap-1.5"><Maximize className="w-3 h-3" /> Manual Scale</span>
                      <span className="text-white/60">{Math.round((effect.params.scale ?? 1.0) * 100)}%</span>
                    </div>
                    <Slider 
                      value={[(effect.params.scale ?? 1.0) * 100]} 
                      onValueChange={(v) => onUpdateParams(effect.id, { scale: v[0] / 100 })}
                      min={10}
                      max={500} 
                      step={1}
                      className="py-2"
                    />
                  </div>

                  {/* INTENSITY SLIDER */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[9px] uppercase font-bold text-white/20">
                      <span className="flex items-center gap-1.5"><Zap className="w-3 h-3" /> Intensity</span>
                      <span className="text-white/60">{Math.round(effect.params.intensity * 100)}%</span>
                    </div>
                    <Slider 
                      value={[effect.params.intensity * 100]} 
                      onValueChange={(v) => onUpdateParams(effect.id, { intensity: v[0] / 100 })}
                      max={200} 
                      className="py-2"
                    />
                  </div>

                  {/* GLOW SLIDER */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[9px] uppercase font-bold text-white/20">
                      <span className="flex items-center gap-1.5"><Sliders className="w-3 h-3" /> Glow Amount</span>
                      <span className="text-white/60">{Math.round(effect.params.glow * 100)}%</span>
                    </div>
                    <Slider 
                      value={[effect.params.glow * 100]} 
                      onValueChange={(v) => onUpdateParams(effect.id, { glow: v[0] / 100 })}
                      max={100} 
                      className="py-2"
                    />
                  </div>

                  {/* COLOR PRESETS */}
                  <div className="space-y-3">
                    <div className="text-[9px] uppercase font-bold text-white/20 flex items-center gap-1.5">
                      <Palette className="w-3 h-3" /> Color Palette
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {colorPresets.map(c => (
                        <button 
                          key={c.hex}
                          title={c.name}
                          onClick={() => onUpdateParams(effect.id, { color: c.hex })}
                          className={`w-6 h-6 rounded-full border-2 transition-all ${effect.params.color === c.hex ? 'border-white scale-110 shadow-lg' : 'border-transparent opacity-40 hover:opacity-100'}`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {activeEffects.length === 0 && (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <p className="text-[10px] uppercase font-bold tracking-widest text-white/10">No effects active</p>
            </div>
          )}
        </div>
      </ScrollArea>
      
      <div className="p-6 border-t border-white/[0.05] bg-black/20">
        <Button variant="outline" className="w-full h-12 rounded-xl border-white/5 bg-white/[0.02] text-[10px] font-bold tracking-widest uppercase hover:bg-white/5">
          Global Settings
        </Button>
      </div>
    </div>
  );
}
