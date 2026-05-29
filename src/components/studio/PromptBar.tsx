import React, { useState } from 'react';
import { Send, Sparkles, Wand2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { nlvfxPromptEffectGeneration } from '@/ai/flows/nlvfx-prompt-effect-generation';
import { VFXEffect } from '@/engine/types';

interface PromptBarProps {
  onEffectGenerated: (effect: VFXEffect) => void;
  onLoading: (isLoading: boolean) => void;
}

export function PromptBar({ onEffectGenerated, onLoading }: PromptBarProps) {
  const [prompt, setPrompt] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    onLoading(true);
    try {
      const result = await nlvfxPromptEffectGeneration({ prompt });
      
      const newEffect: VFXEffect = {
        id: Math.random().toString(36),
        name: result.effectName,
        type: result.effectType,
        anchor: result.targetAnchor,
        material: result.materialProperties,
        animation: result.animationStyle,
        active: true,
        params: {
          particleBehavior: result.particleBehavior,
          lighting: result.lightingProperties
        }
      };

      onEffectGenerated(newEffect);
      setPrompt('');
    } catch (err) {
      console.error("Prompt error", err);
    } finally {
      onLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="relative group">
      <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 via-secondary/20 to-primary/20 rounded-2xl blur opacity-25 group-focus-within:opacity-50 transition duration-1000 group-focus-within:duration-200"></div>
      <div className="relative glass flex items-center p-2 rounded-2xl border border-studio-edge focus-within:border-primary/50 transition-all duration-300">
        <div className="px-4">
          <Sparkles className="w-5 h-5 text-secondary animate-pulse" />
        </div>
        <Input 
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g., 'Put a glowing plasma sword in my right hand'..."
          className="flex-1 bg-transparent border-none focus-visible:ring-0 text-lg placeholder:text-muted-foreground font-headline font-medium"
        />
        <div className="flex gap-2 pr-2">
          <Button type="submit" disabled={!prompt.trim()} className="bg-primary hover:bg-primary/80 text-white rounded-xl px-6 font-headline font-bold tracking-wide">
            <Wand2 className="mr-2 w-4 h-4" />
            GENERATE
          </Button>
        </div>
      </div>
    </form>
  );
}
