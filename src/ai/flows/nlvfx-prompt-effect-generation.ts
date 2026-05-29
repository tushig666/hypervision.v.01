'use server';
/**
 * @fileOverview AI Command Interpreter for NovaLens AI.
 * Translates natural language VFX requests into structured, executable intents.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

// The specific action the AI is requesting the engine to perform
const VFXActionSchema = z.enum(['attach', 'remove', 'modify']);

// The structured intent representing a single command
const VFXIntentSchema = z.object({
  action: VFXActionSchema.describe('The action to perform: attach a new asset, remove one, or modify parameters.'),
  asset: z.string().describe('The key of the asset to use (e.g., "sword", "shield", "wings", "crown").'),
  target: z.enum(['hand', 'wrist', 'head', 'back', 'body', 'eyes', 'fingers']).describe('The physical anchor point for the effect.'),
  params: z.object({
    scale: z.number().optional().default(1.0),
    color: z.string().optional().describe('CSS hex color code if a specific color is mentioned.'),
    intensity: z.number().optional().default(1.0),
    glow: z.number().optional().default(0.8)
  }).optional()
});

export type VFXIntent = z.infer<typeof VFXIntentSchema>;

const NLVFXCommandInputSchema = z.object({
  prompt: z.string().describe('The user command (e.g., "Put a glowing blue sword in my hand and wings on my back").'),
});

const NLVFXCommandOutputSchema = z.object({
  intents: z.array(VFXIntentSchema).describe('A list of structured commands derived from the user prompt.'),
  reasoning: z.string().describe('A brief explanation of why these intents were chosen.')
});

const commandInterpreterPrompt = ai.definePrompt({
  name: 'commandInterpreterPrompt',
  input: { schema: NLVFXCommandInputSchema },
  output: { schema: NLVFXCommandOutputSchema },
  prompt: `You are the Command Interpreter for a real-time VFX engine. 
Your job is to parse a user's natural language request and convert it into one or more structured "Intents".

Available Assets: sword, shield, crown, wings, ring, aura, particles.
Available Anchors: hand, wrist, head, back, body, eyes, fingers.

Rules:
1. If the user mentions multiple items, create multiple intents.
2. Map descriptive words to the closest Available Asset (e.g., "blade" -> "sword", "helmet" -> "crown").
3. Map descriptive anchors to Available Anchors (e.g., "arm" -> "wrist", "spine" -> "back").
4. Extract colors (e.g., "red", "blue", "neon green").
5. Default action is always 'attach' unless they say 'remove' or 'clear'.

Example:
User: "Give me a glowing red sword and a shield"
Output:
{
  "intents": [
    { "action": "attach", "asset": "sword", "target": "hand", "params": { "color": "#ff0000", "glow": 1.2 } },
    { "action": "attach", "asset": "shield", "target": "wrist" }
  ],
  "reasoning": "User requested two distinct assets with a color parameter for the first."
}

User Prompt:
{{{prompt}}}`,
});

export async function nlvfxPromptEffectGeneration(input: { prompt: string }) {
  const { output } = await commandInterpreterPrompt(input);
  if (!output) throw new Error('AI failed to interpret command.');
  return output;
}
