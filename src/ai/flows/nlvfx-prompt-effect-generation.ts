
'use server';
/**
 * @fileOverview HyperVision Global Command Interpreter.
 * Translates NL to structured spatial intents for world-space placement.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const VFXIntentSchema = z.object({
  action: z.enum(['attach', 'remove', 'modify']),
  asset: z.string().describe('Asset keyword: sword, shield, crown, wings, portal, hologram, fire, aura.'),
  target: z.string().describe('Spatial anchor: hand, wrist, head, back, chest, floor, wall, desk, cup, phone, laptop.'),
  params: z.object({
    scale: z.number().optional().default(1.0),
    color: z.string().optional().describe('CSS hex color.'),
    intensity: z.number().optional().default(1.0),
    glow: z.number().optional().default(0.8)
  }).optional()
});

export type VFXIntent = z.infer<typeof VFXIntentSchema>;

const NLVFXCommandInputSchema = z.object({
  prompt: z.string(),
});

const NLVFXCommandOutputSchema = z.object({
  intents: z.array(VFXIntentSchema),
  reasoning: z.string()
});

const hyperVisionPrompt = ai.definePrompt({
  name: 'hyperVisionPrompt',
  input: { schema: NLVFXCommandInputSchema },
  output: { schema: NLVFXCommandOutputSchema },
  prompt: `You are the Master Command Interpreter for HyperVision, a Production-Grade Spatial AI VFX Platform.

Available Assets: sword, shield, crown, wings, portal, hologram, fire, aura.
Available Anchors: hand, head, back, chest, floor, wall, desk, [any object class like cup, phone, bottle].

Logic:
1. Decompose prompts into atomic intents.
2. Map locations: "behind me" -> "back", "on the ground" -> "floor", "against the surface" -> "wall".
3. Identify physical objects: "on the cup" -> target: "cup".
4. Determine action: 'attach' is default. 'remove' for clearing.

User Prompt:
{{{prompt}}}`,
});

export async function nlvfxPromptEffectGeneration(input: { prompt: string }) {
  const { output } = await hyperVisionPrompt(input);
  if (!output) throw new Error('AI interpretation failure.');
  return output;
}
