
import React from 'react';
import { Activity, Gauge, Radio, Box as BoxIcon } from 'lucide-react';

interface TelemetryProps {
  fps: number;
  latency: number;
  confidence: number;
  detectionsCount?: number;
}

export function Telemetry({ fps, latency, confidence, detectionsCount = 0 }: TelemetryProps) {
  return (
    <div className="absolute top-6 left-6 flex flex-col gap-3 pointer-events-none">
      <div className="flex items-center gap-3 glass-panel px-4 py-2 rounded-lg border-l-4 border-l-primary animate-in fade-in slide-in-from-left-4 duration-500">
        <Activity className="w-4 h-4 text-primary" />
        <div className="flex flex-col">
          <span className="text-[9px] uppercase font-bold tracking-widest text-white/40 font-headline">Neural FPS</span>
          <span className="text-sm font-code font-bold text-white/80">{fps}</span>
        </div>
      </div>

      <div className="flex items-center gap-3 glass-panel px-4 py-2 rounded-lg border-l-4 border-l-secondary animate-in fade-in slide-in-from-left-4 duration-700">
        <Gauge className="w-4 h-4 text-secondary" />
        <div className="flex flex-col">
          <span className="text-[9px] uppercase font-bold tracking-widest text-white/40 font-headline">Inference</span>
          <span className="text-sm font-code font-bold text-white/80">{latency}ms</span>
        </div>
      </div>

      <div className="flex items-center gap-3 glass-panel px-4 py-2 rounded-lg border-l-4 border-l-green-400 animate-in fade-in slide-in-from-left-4 duration-1000">
        <Radio className="w-4 h-4 text-green-400" />
        <div className="flex flex-col">
          <span className="text-[9px] uppercase font-bold tracking-widest text-white/40 font-headline">Hand Sync</span>
          <span className="text-sm font-code font-bold text-white/80">{(confidence * 100).toFixed(0)}%</span>
        </div>
      </div>

      {detectionsCount > 0 && (
        <div className="flex items-center gap-3 glass-panel px-4 py-2 rounded-lg border-l-4 border-l-orange-400 animate-in fade-in slide-in-from-left-4 duration-1000">
          <BoxIcon className="w-4 h-4 text-orange-400" />
          <div className="flex flex-col">
            <span className="text-[9px] uppercase font-bold tracking-widest text-white/40 font-headline">Objects</span>
            <span className="text-sm font-code font-bold text-white/80">{detectionsCount}</span>
          </div>
        </div>
      )}
    </div>
  );
}
