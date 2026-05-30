
'use server';
/**
 * @fileOverview HYPERVISION Semantic Intent Generator.
 * Translates natural language into normalized spatial intents.
 * Hardened with heuristic fallbacks for API quota resilience.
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
  prompt: `You are the Master Intent Generator for HYPERVISION.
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

/**
 * Heuristic Fallback Parser.
 * Used when GenAI quota is exhausted or service is unavailable.
 */
function heuristicIntentParser(prompt: string): z.infer<typeof NLVFXCommandOutputSchema> {
  const p = prompt.toLowerCase();
  
  // Basic asset detection
  let asset = "default";
  let category: any = "effect";
  let target: any = "world";

  if (p.includes('crown')) { asset = 'crown'; category = 'headwear'; target = 'head'; }
  else if (p.includes('wing')) { asset = 'wings'; category = 'body'; target = 'back'; }
  else if (p.includes('sword') || p.includes('blade')) { asset = 'sword'; category = 'weapon'; target = 'hand'; }
  else if (p.includes('shield')) { asset = 'shield'; category = 'accessory'; target = 'hand'; }
  else if (p.includes('cigarette')) { asset = 'cigarette'; category = 'accessory'; target = 'hand'; }
  else if (p.includes('portal')) { asset = 'portal'; category = 'effect'; target = 'world'; }

  // Basic action detection
  let action: any = "attach";
  if (p.includes('remove') || p.includes('delete') || p.includes('clear') || p.includes('take off')) {
    action = 'remove';
  } else if (p.includes('spawn') || p.includes('create')) {
    action = 'spawn';
  }

  // Style detection
  let style = "neon";
  if (p.includes('gold')) style = 'gold';
  if (p.includes('red')) style = 'plasma';
  if (p.includes('realistic')) style = 'realistic';

  return {
    intents: [{
      action,
      asset,
      category,
      target,
      intensity: 0.8,
      style
    }],
    reasoning: "Heuristic match (AI Offline/Quota Restricted)"
  };
}

export async function nlvfxPromptEffectGeneration(input: { prompt: string }) {
  try {
    const { output } = await hyperVisionPrompt(input);
    if (!output) throw new Error('AI interpretation failure.');
    return output;
  } catch (err: any) {
    // Check for Quota/Rate Limit Errors (429)
    if (err.message?.includes('429') || err.message?.includes('QUOTA') || err.message?.includes('RESOURCE_EXHAUSTED')) {
      console.warn("[IntentEngine] Quota Exhausted. Using Heuristic Fallback.");
      return heuristicIntentParser(input.prompt);
    }
    
    // Fallback for any other GenAI failure
    console.error("[IntentEngine] GenAI Critical Failure:", err);
    return heuristicIntentParser(input.prompt);
  }
}
