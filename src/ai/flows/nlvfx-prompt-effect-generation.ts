
'use server';
/**
 * @fileOverview NovaLens AI Semantic Intent Generator.
 * Translates natural language into normalized spatial intents.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const VFXIntentSchema = z.object({
  action: z.enum(['attach', 'spawn', 'modify', 'remove']),
  asset: z.string().describe('Normalized concept name (e.g., crown, sword, wings, cigarette).'),
  category: z.enum(['headwear', 'hand', 'body', 'accessory', 'weapon', 'effect']),
  target: z.enum(['head', 'hand', 'left_hand', 'right_hand', 'back', 'body', 'world']),
  intensity: z.number().min(0).max(1).describe('The intensity of the effect (0-1).'),
  style: z.string().optional().describe('Visual style hint (e.g., neon, gold, realistic, plasma).')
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
  prompt: `You are the Master Intent Generator for NovaLens AI.
Your ONLY job is to convert natural language into structured semantic intent.

RULES:
1. Normalize assets: "king crown", "gold crown" -> "crown"; "smoking", "cigarettes" -> "cigarette"; "angel wings" -> "wings".
2. If asset is unknown, still return its normalized concept string. NEVER return null.
3. Map actions: "put on", "add", "attach" -> "attach"; "spawn", "create" -> "spawn"; "take off", "clear" -> "remove".
4. Determine target: "behind me" -> "back", "on my head" -> "head", "in my left hand" -> "left_hand".
5. Style hint: Extract aesthetic descriptions (e.g., "glowing red", "rusty", "cyberpunk").

Input:
{{{prompt}}}`,
});

export async function nlvfxPromptEffectGeneration(input: { prompt: string }) {
  const { output } = await hyperVisionPrompt(input);
  if (!output) throw new Error('AI interpretation failure.');
  return output;
}
