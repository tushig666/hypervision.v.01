
import React, { useState } from 'react';
import { Sparkles, Loader2, Plus } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { nlvfxPromptEffectGeneration } from '@/ai/flows/nlvfx-prompt-effect-generation';
import { VFXEffect } from '@/engine/types';
import { useStudioStore } from '@/hooks/use-studio-store';
import { resolveAsset } from '@/engine/assets/registry';
import { motion, AnimatePresence } from 'framer-motion';

interface PromptBarProps {
  onEffectGenerated: (effect: VFXEffect) => void;
}

export function PromptBar({ onEffectGenerated }: PromptBarProps) {
  const [prompt, setPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const { addLog } = useStudioStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isProcessing) return;

    setIsProcessing(true);
    addLog(`Interpreting command: "${prompt}"`, 'info');

    try {
      const result = await nlvfxPromptEffectGeneration({ prompt });
      
      // RUNTIME AUDIT: LOG RAW AI INTENT
      console.debug('[Audit] Gemini Output JSON:', JSON.stringify(result, null, 2));
      addLog(`AI Reasoning: ${result.reasoning}`, 'ai');

      // Process each intent returned by the AI
      result.intents.forEach(intent => {
        // 1. Resolve asset from registry
        const assetMeta = resolveAsset(intent.asset);
        
        if (!assetMeta && intent.action === 'attach') {
          addLog(`Asset "${intent.asset}" not found. Falling back to debug cube.`, 'warn');
        }

        const newEffect: VFXEffect = {
          id: Math.random().toString(36).substring(7),
          name: assetMeta ? assetMeta.id : intent.asset,
          type: (assetMeta?.type as any) || 'other',
          anchor: intent.target,
          material: [],
          animation: ['dynamic'],
          active: true,
          params: {
            intensity: intent.params?.intensity || 1.0,
            glow: intent.params?.glow || 0.8,
            color: intent.params?.color || '#477aff'
          }
        };

        onEffectGenerated(newEffect);
      });

      setPrompt('');
    } catch (err) {
      console.error(err);
      addLog('Failed to process AI command. Please try again.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const suggestions = ["Add a sword", "Give me wings", "Put a crown on my head"];

  return (
    <div className="space-y-4">
      <AnimatePresence>
        {!isProcessing && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-center gap-2"
          >
            {suggestions.map(s => (
              <button 
                key={s}
                onClick={() => setPrompt(s)}
                className="text-[9px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-full bg-white/5 border border-white/5 text-white/40 hover:text-white hover:bg-white/10 transition-all"
              >
                {s}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleSubmit} className="relative group w-full">
        <div className="relative bg-[#0F0F11]/80 backdrop-blur-3xl p-2 rounded-2xl flex items-center border border-white/[0.08] shadow-2xl focus-within:border-primary/50 transition-all duration-500">
          <div className="flex items-center gap-4 px-4 text-white/20">
            <Sparkles className="w-5 h-5" />
            <div className="w-px h-6 bg-white/10" />
          </div>

          <Input 
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={isProcessing}
            placeholder="What should I add? (e.g., 'a glowing sword and a crown')"
            className="flex-1 bg-transparent border-none focus-visible:ring-0 text-sm placeholder:text-white/10 font-medium h-12"
          />

          <Button 
            type="submit" 
            disabled={!prompt.trim() || isProcessing}
            className="h-10 px-6 bg-primary hover:bg-primary/90 text-white rounded-xl font-bold tracking-widest transition-all disabled:opacity-20"
          >
            {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : (
              <>
                <Plus className="mr-2 w-4 h-4" />
                EXECUTE
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
