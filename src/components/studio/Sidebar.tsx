import React from 'react';
import { Layers, Settings, Trash2, Power, Eye, EyeOff } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { VFXEffect } from '@/engine/types';

interface SidebarProps {
  activeEffects: VFXEffect[];
  onRemove: (id: string) => void;
}

export function Sidebar({ activeEffects, onRemove }: SidebarProps) {
  return (
    <div className="glass w-80 flex flex-col rounded-xl overflow-hidden animate-in slide-in-from-right-8 duration-500">
      <div className="p-4 border-b border-studio-edge bg-primary/5">
        <div className="flex items-center gap-2 mb-1">
          <Layers className="w-5 h-5 text-primary" />
          <h3 className="font-headline font-bold text-sm uppercase tracking-widest">Active FX Stack</h3>
        </div>
        <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-tighter">Synchronized with Neural Core</p>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          {activeEffects.map((effect) => (
            <div key={effect.id} className="glass p-4 rounded-xl border-l-4 border-l-primary group animate-in zoom-in-95 duration-300">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h4 className="font-headline font-bold text-sm text-primary mb-0.5">{effect.name}</h4>
                  <div className="flex gap-1.5 flex-wrap">
                    <span className="text-[9px] font-bold uppercase tracking-widest px-1.5 py-0.5 bg-white/5 rounded text-muted-foreground">{effect.type}</span>
                    <span className="text-[9px] font-bold uppercase tracking-widest px-1.5 py-0.5 bg-primary/10 rounded text-primary">@{effect.anchor}</span>
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="w-8 h-8 opacity-40 hover:opacity-100 transition-opacity">
                    <Eye className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => onRemove(effect.id)} className="w-8 h-8 opacity-40 hover:opacity-100 hover:text-destructive transition-opacity">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-widest opacity-50">
                  <span>Emission Power</span>
                  <span>85%</span>
                </div>
                <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full bg-primary w-[85%] rounded-full shadow-[0_0_8px_rgba(71,122,255,0.8)]" />
                </div>
              </div>
            </div>
          ))}

          {activeEffects.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-center opacity-20 border-2 border-dashed border-studio-edge rounded-2xl">
              <Layers className="w-12 h-12 mb-4" />
              <p className="font-headline font-bold uppercase tracking-widest text-xs">No active injections</p>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-4 border-t border-studio-edge bg-black/20">
        <Button variant="outline" className="w-full border-studio-edge font-headline font-bold tracking-wide hover:bg-white/5 uppercase py-6">
          <Settings className="mr-2 w-4 h-4" />
          Engine Configuration
        </Button>
      </div>
    </div>
  );
}
