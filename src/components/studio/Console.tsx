import React from 'react';
import { Terminal, ShieldCheck, Zap, Sparkles } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

interface ConsoleProps {
  logs: { id: string; message: string; type: 'info' | 'warn' | 'error' | 'ai' }[];
}

export function Console({ logs }: ConsoleProps) {
  return (
    <div className="glass h-full flex flex-col rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-studio-edge bg-primary/5">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-primary" />
          <span className="text-xs font-headline font-bold uppercase tracking-widest">Neural Console v2.0</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-[10px] font-code opacity-50 uppercase">Active</span>
        </div>
      </div>
      
      <ScrollArea className="flex-1 p-4 font-code text-sm">
        <div className="space-y-3">
          {logs.map((log) => (
            <div key={log.id} className="flex gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <span className="opacity-30 shrink-0 text-xs mt-0.5">[{new Date().toLocaleTimeString()}]</span>
              <div className="flex items-start gap-2">
                {log.type === 'ai' && <Sparkles className="w-3.5 h-3.5 text-secondary shrink-0 mt-0.5" />}
                {log.type === 'info' && <ShieldCheck className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />}
                <p className={cn(
                  "leading-relaxed",
                  log.type === 'ai' ? "text-secondary font-semibold" : "text-white/80",
                  log.type === 'error' && "text-destructive"
                )}>
                  {log.message}
                </p>
              </div>
            </div>
          ))}
          {logs.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full opacity-20 py-10">
              <Zap className="w-10 h-10 mb-2" />
              <p className="text-xs uppercase tracking-widest font-headline">Waiting for telemetry...</p>
            </div>
          )}
        </div>
      </ScrollArea>
      
      <div className="p-3 border-t border-studio-edge flex items-center gap-2 bg-black/20">
        <div className="w-1.5 h-3 bg-primary animate-pulse" />
        <span className="text-[10px] font-code text-muted-foreground uppercase tracking-wider">System Operational - Monitoring Pipeline</span>
      </div>
    </div>
  );
}
