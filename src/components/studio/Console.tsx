
import React from 'react';
import { Terminal, ShieldCheck, Zap, Sparkles, AlertTriangle, Info } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

interface ConsoleProps {
  logs: { id: string; message: string; type: 'info' | 'warn' | 'error' | 'ai'; timestamp: number }[];
}

export function Console({ logs }: ConsoleProps) {
  return (
    <div className="glass-panel h-full flex flex-col rounded-xl overflow-hidden border border-white/5">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/5 bg-white/[0.02]">
        <div className="flex items-center gap-3">
          <Terminal className="w-4 h-4 text-primary" />
          <span className="text-[10px] font-headline font-bold uppercase tracking-[0.2em] text-white/70">Neural Telemetry Hub</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.5)]" />
            <span className="text-[8px] font-code text-white/40 uppercase tracking-widest font-bold">Uptime: 100%</span>
          </div>
        </div>
      </div>
      
      <ScrollArea className="flex-1 p-5 font-code text-[11px] bg-black/40">
        <div className="flex flex-col-reverse gap-3">
          <AnimatePresence initial={false}>
            {logs.map((log) => (
              <motion.div 
                key={log.id} 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex gap-4 group"
              >
                <span className="opacity-20 shrink-0 tabular-nums">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
                <div className="flex items-start gap-2.5">
                  <div className="mt-0.5">
                    {log.type === 'ai' && <Sparkles className="w-3.5 h-3.5 text-secondary" />}
                    {log.type === 'info' && <ShieldCheck className="w-3.5 h-3.5 text-primary" />}
                    {log.type === 'warn' && <AlertTriangle className="w-3.5 h-3.5 text-yellow-500" />}
                    {log.type === 'error' && <Info className="w-3.5 h-3.5 text-destructive" />}
                  </div>
                  <p className={cn(
                    "leading-relaxed tracking-wide",
                    log.type === 'ai' ? "text-secondary font-semibold neon-text" : "text-white/60",
                    log.type === 'error' && "text-destructive font-bold",
                    log.type === 'warn' && "text-yellow-500/80"
                  )}>
                    {log.message}
                  </p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          
          {logs.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 opacity-10">
              <Zap className="w-12 h-12 mb-4" />
              <p className="text-[10px] uppercase tracking-[0.3em] font-headline font-bold">Listening for system events</p>
            </div>
          )}
        </div>
      </ScrollArea>
      
      <div className="px-5 py-2 border-t border-white/5 bg-white/[0.01] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-1 h-3 bg-primary animate-pulse" />
          <span className="text-[8px] font-code text-white/30 uppercase tracking-[0.2em] font-bold">Session ID: HV-01-2024-SYS</span>
        </div>
        <span className="text-[8px] font-code text-white/20">READY_FOR_INPUT</span>
      </div>
    </div>
  );
}
