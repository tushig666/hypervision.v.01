import React from 'react';
import { Activity, Cpu, Gauge, Radio } from 'lucide-react';

interface TelemetryProps {
  fps: number;
  latency: number;
  confidence: number;
}

export function Telemetry({ fps, latency, confidence }: TelemetryProps) {
  return (
    <div className="absolute top-6 left-6 flex flex-col gap-3 pointer-events-none">
      <div className="flex items-center gap-3 glass px-4 py-2 rounded-lg border-l-4 border-l-primary animate-in fade-in slide-in-from-left-4 duration-500">
        <Activity className="w-4 h-4 text-primary" />
        <div className="flex flex-col">
          <span className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground font-headline">Processing Rate</span>
          <span className="text-lg font-code font-bold">{fps} <span className="text-xs font-normal opacity-50">FPS</span></span>
        </div>
      </div>

      <div className="flex items-center gap-3 glass px-4 py-2 rounded-lg border-l-4 border-l-secondary animate-in fade-in slide-in-from-left-4 duration-700">
        <Gauge className="w-4 h-4 text-secondary" />
        <div className="flex flex-col">
          <span className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground font-headline">Neural Latency</span>
          <span className="text-lg font-code font-bold">{latency} <span className="text-xs font-normal opacity-50">ms</span></span>
        </div>
      </div>

      <div className="flex items-center gap-3 glass px-4 py-2 rounded-lg border-l-4 border-l-green-400 animate-in fade-in slide-in-from-left-4 duration-1000">
        <Radio className="w-4 h-4 text-green-400" />
        <div className="flex flex-col">
          <span className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground font-headline">Tracking Sync</span>
          <span className="text-lg font-code font-bold">{(confidence * 100).toFixed(1)}<span className="text-xs font-normal opacity-50">%</span></span>
        </div>
      </div>
    </div>
  );
}
