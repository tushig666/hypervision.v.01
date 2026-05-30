"use client";

import React, { useState } from 'react';
import { Sparkles, Loader2, Plus } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { nlvfxPromptEffectGeneration } from '@/ai/flows/nlvfx-prompt-effect-generation';
import { VFXEffect, EffectType } from '@/engine/types';
import { useStudioActions } from '@/hooks/use-studio-store';
import { resolveAsset } from '@/engine/assets/assetResolver';
import { motion, AnimatePresence } from 'framer-motion';

interface PromptBarProps {
  onEffectGenerated: (effect: VFXEffect) => void;
}

/**
 * Infer visual properties from semantic keywords.
 * Implements "Color Intelligence" rules.
 */
function inferVisualParams(asset: string, style: string = '') {
  const a = asset.toLowerCase();
  const s = style.toLowerCase();

  // 1. DEFAULT BASE PARAMS
  const params = {
    intensity: 1.0,
    glow: 0.5,
    color: '#477aff',
    roughness: 0.5,
    metalness: 0.5,
    opacity: 0.8,
    scale: 1.0
  };

  // 2. SEMANTIC COLOR INTELLIGENCE
  if (a.includes('crown') || a.includes('gold')) {
    params.color = '#FFD700';
    params.metalness = 1.0;
    params.roughness = 0.2;
    params.glow = 0.8;
  } else if (a.includes('cigarette') || a.includes('smoke')) {
    params.color = '#FFFFFF';
    params.opacity = 0.6;
    params.glow = 0.2;
  } else if (a.includes('glass') || a.includes('diamond')) {
    params.color = '#E0F7FA';
    params.opacity = 0.3;
    params.roughness = 0.1;
  } else if (a.includes('fire') || a.includes('plasma') || s.includes('red')) {
    params.color = '#FF4D4D';
    params.glow = 2.0;
  } else if (a.includes('neon') || s.includes('neon')) {
    params.glow = 3.0;
  }

  // 3. OVERRIDE WITH STYLE PROMPT
  if (s.includes('gold')) params.color = '#FFD700';
  if (s.includes('red')) params.color = '#FF4D4D';
  if (s.includes('blue')) params.color = '#477AFF';
  if (s.includes('green')) params.color = '#2ECC71';

  return params;
}

export function PromptBar({ onEffectGenerated }: PromptBarProps) {
  const [prompt, setPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const { addLog } = useStudioActions();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isProcessing) return;

    setIsProcessing(true);
    addLog?.(`Decoding intent: "${prompt}"`, 'info');

    try {
      const result = await nlvfxPromptEffectGeneration({ prompt });
      
      addLog?.(`AI Reason: ${result.reasoning}`, 'ai');

      for (const intent of result.intents) {
        // RESOLVE SEMANTIC LAYER (Async)
        const resolution = await resolveAsset(intent.asset);
        
        // INFER VISUAL INTELLIGENCE
        const visualParams = inferVisualParams(intent.asset, intent.style);

        const newEffect: VFXEffect = {
          id: Math.random().toString(36).substring(7),
          name: intent.asset,
          type: (intent.category as EffectType) || 'other',
          anchor: intent.target === 'left_hand' ? 'left_hand' : 
                  intent.target === 'right_hand' ? 'right_hand' : 
                  intent.target === 'hand' ? 'right_hand' : intent.target,
          material: [],
          animation: ['dynamic'],
          active: intent.action !== 'remove',
          params: {
            ...visualParams,
            intensity: intent.intensity || visualParams.intensity,
          },
          procedural: resolution.procedural
        };

        if (intent.action === 'remove') {
          addLog?.(`Removal intent for: ${intent.asset}`, 'warn');
          // State management for removal handled in store via actions
        } else {
          onEffectGenerated(newEffect);
        }
      }

      setPrompt('');
    } catch (err) {
      console.error(err);
      addLog?.('Intent resolution failed.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const suggestions = ["Add a crown on my head", "Put a cigarette in my hand", "Spawn wings on my back"];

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
                type="button"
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
        <div className="relative glass-panel p-2 rounded-2xl flex items-center border border-white/[0.08] shadow-2xl focus-within:border-primary/50 transition-all duration-500">
          <div className="flex items-center gap-4 px-4 text-white/20">
            <Sparkles className="w-5 h-5" />
            <div className="w-px h-6 bg-white/10" />
          </div>

          <Input 
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={isProcessing}
            placeholder="Intent: 'add a crown'"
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
                SEND INTENT
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
