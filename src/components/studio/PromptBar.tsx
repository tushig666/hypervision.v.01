import React, { useState } from 'react';
import { Sparkles, Wand2, Loader2, Command } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { nlvfxPromptEffectGeneration } from '@/ai/flows/nlvfx-prompt-effect-generation';
import { VFXEffect } from '@/engine/types';
import { motion, AnimatePresence } from 'framer-motion';

interface PromptBarProps {
  onEffectGenerated: (effect: VFXEffect) => void;
  onLoading: (isLoading: boolean) => void;
}

export function PromptBar({ onEffectGenerated, onLoading }: PromptBarProps) {
  const [prompt, setPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isProcessing) return;

    setIsProcessing(true);
    onLoading(true);
    
    try {
      const result = await nlvfxPromptEffectGeneration({ prompt });
      
      const newEffect: VFXEffect = {
        id: Math.random().toString(36).substring(7),
        name: result.effectName,
        type: result.effectType,
        anchor: result.targetAnchor,
        material: result.materialProperties,
        animation: result.animationStyle,
        active: true,
        params: {
          particleBehavior: result.particleBehavior,
          lighting: result.lightingProperties,
          intensity: 1.0,
          color: result.materialProperties.includes('red') ? '#ff4d4d' : 
                 result.materialProperties.includes('blue') ? '#477aff' : '#00bfff'
        }
      };

      onEffectGenerated(newEffect);
      setPrompt('');
    } catch (err) {
      console.error("Neural parsing failed", err);
    } finally {
      setIsProcessing(false);
      onLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="relative group w-full">
      <AnimatePresence>
        {isProcessing && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute -top-8 left-0 right-0 flex justify-center"
          >
            <div className="flex items-center gap-2 px-3 py-1 bg-primary/20 backdrop-blur-md rounded-full border border-primary/30">
              <Loader2 className="w-3 h-3 text-primary animate-spin" />
              <span className="text-[8px] uppercase tracking-widest font-bold text-primary">Synthesizing Intent...</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative glass-panel p-1.5 rounded-2xl flex items-center border border-white/10 group-focus-within:border-primary/40 transition-all duration-500 neon-border">
        <div className="flex items-center gap-3 px-4 text-white/30 group-focus-within:text-primary transition-colors">
          <Sparkles className="w-5 h-5" />
          <div className="w-px h-6 bg-white/10" />
        </div>

        <Input 
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          disabled={isProcessing}
          placeholder="e.g., 'Augment my right hand with a spinning crystalline kinetic blade'..."
          className="flex-1 bg-transparent border-none focus-visible:ring-0 text-sm placeholder:text-white/20 font-headline font-medium h-12"
        />

        <div className="flex items-center gap-3 pr-2">
          <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 bg-white/5 rounded border border-white/5 text-[9px] font-code opacity-30">
            <Command className="w-3 h-3" />
            <span>ENTER</span>
          </div>
          <Button 
            type="submit" 
            disabled={!prompt.trim() || isProcessing}
            className="h-10 px-6 bg-primary hover:bg-primary/90 text-white rounded-xl font-headline font-bold tracking-widest transition-all neon-glow disabled:opacity-50 disabled:bg-white/10"
          >
            {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : (
              <>
                <Wand2 className="mr-2 w-4 h-4" />
                GENERATE
              </>
            )}
          </Button>
        </div>
      </div>
    </form>
  );
}