'use server';
/**
 * @fileOverview A Genkit flow for interpreting natural language VFX commands and generating structured effect metadata.
 *
 * - nlvfxPromptEffectGeneration - A function that handles the natural language VFX prompt processing.
 * - NLVFXPromptEffectGenerationInput - The input type for the nlvfxPromptEffectGeneration function.
 * - NLVFXPromptEffectGenerationOutput - The return type for the nlvfxPromptEffectGeneration function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

// Input Schema
const NLVFXPromptEffectGenerationInputSchema = z.object({
  prompt: z.string().describe('The natural language command for VFX generation (e.g., "Put a glowing plasma sword in my hand").'),
});
export type NLVFXPromptEffectGenerationInput = z.infer<typeof NLVFXPromptEffectGenerationInputSchema>;

// Output Schema
const NLVFXPromptEffectGenerationOutputSchema = z.object({
  effectName: z.string().describe('A concise descriptive name for the generated VFX effect, derived from the prompt (e.g., "Glowing Plasma Sword").'),
  effectType: z.enum(['weapon', 'armor', 'wings', 'particles', 'shield', 'aura', 'portal', 'ui', 'other']).describe('The general category of the VFX effect (e.g., "weapon", "armor", "wings", "particles", "shield", "aura", "portal", "ui", "other").'),
  targetAnchor: z.string().describe('The primary body part, joint, or environmental object where the VFX should be anchored (e.g., "hand", "wrist", "back", "fingers", "body", "head", "environment", "eyes").'),
  materialProperties: z.array(z.string()).describe('A list of keywords describing the material and visual properties of the VFX (e.g., "glowing", "plasma", "holographic", "cyberpunk neon", "magical", "energy", "dark matter", "sci-fi", "molten", "electric").'),
  animationStyle: z.array(z.string()).describe('A list of keywords describing the animation characteristics of the VFX (e.g., "flaming", "orbiting", "floating", "pulsing", "dynamic", "sparkling", "waving", "glitching", "swirling", "radiant", "static").'),
  particleBehavior: z.array(z.string()).optional().describe('A list of keywords describing particle-specific behaviors if applicable (e.g., "emitting", "dispersing", "collecting", "streamlined", "chaotic", "flickering", "dense").'),
  lightingProperties: z.array(z.string()).optional().describe('A list of keywords describing lighting aspects of the VFX (e.g., "radiant", "soft glow", "hard light", "directional", "point source", "volumetric", "neon").')
});
export type NLVFXPromptEffectGenerationOutput = z.infer<typeof NLVFXPromptEffectGenerationOutputSchema>;

// Define the prompt
const nlvfxParserPrompt = ai.definePrompt({
  name: 'nlvfxParserPrompt',
  input: { schema: NLVFXPromptEffectGenerationInputSchema },
  output: { schema: NLVFXPromptEffectGenerationOutputSchema },
  prompt: `You are an advanced AI parser pipeline for a real-time browser-native VFX engine. Your task is to interpret natural language commands from a VFX artist and translate them into structured, actionable metadata that can be used to generate visual effects.

Analyze the user's prompt carefully to extract the following information:
1.  **effectName**: A brief, descriptive name for the overall effect.
2.  **effectType**: Categorize the effect as 'weapon', 'armor', 'wings', 'particles', 'shield', 'aura', 'portal', 'ui', or 'other'.
3.  **targetAnchor**: Identify the primary body part, joint, or environmental object where the VFX should be anchored. Examples: "hand", "wrist", "back", "fingers", "body", "head", "environment", "eyes".
4.  **materialProperties**: List descriptive keywords about the material and visual nature of the VFX. Examples: "glowing", "plasma", "holographic", "cyberpunk neon", "magical", "energy", "dark matter", "sci-fi", "molten", "electric", "red", "blue", "fiery".
5.  **animationStyle**: List descriptive keywords about how the VFX animates or moves. Examples: "flaming", "orbiting", "floating", "pulsing", "dynamic", "sparkling", "waving", "glitching", "swirling", "radiant", "static", "cinematic".
6.  **particleBehavior** (optional): If the effect involves particles, list keywords describing their behavior. Examples: "emitting", "dispersing", "collecting", "streamlined", "chaotic", "flickering", "dense", "volumetric".
7.  **lightingProperties** (optional): List keywords describing the lighting characteristics of the VFX. Examples: "radiant", "soft glow", "hard light", "directional", "point source", "volumetric", "neon", "ambient".

If a property is not explicitly mentioned or clearly implied, use sensible defaults or leave optional fields empty (arrays should be empty if no keywords apply). Always prioritize keywords directly from the prompt.

Here are some examples:

User Prompt: "Put a glowing plasma sword in my hand"
Output:
{
  "effectName": "Glowing Plasma Sword",
  "effectType": "weapon",
  "targetAnchor": "hand",
  "materialProperties": ["glowing", "plasma"],
  "animationStyle": ["dynamic"],
  "particleBehavior": ["emitting"],
  "lightingProperties": ["radiant"]
}

User Prompt: "Generate holographic dragon wings behind me"
Output:
{
  "effectName": "Holographic Dragon Wings",
  "effectType": "wings",
  "targetAnchor": "back",
  "materialProperties": ["holographic"],
  "animationStyle": ["waving", "dynamic"],
  "lightingProperties": ["soft glow", "neon"]
}

User Prompt: "Attach cyberpunk neon armor to my body"
Output:
{
  "effectName": "Cyberpunk Neon Armor",
  "effectType": "armor",
  "targetAnchor": "body",
  "materialProperties": ["cyberpunk neon"],
  "animationStyle": ["static", "glowing"],
  "lightingProperties": ["neon"]
}

User Prompt: "Create floating magical particles around my fingers"
Output:
{
  "effectName": "Floating Magical Particles",
  "effectType": "particles",
  "targetAnchor": "fingers",
  "materialProperties": ["magical"],
  "animationStyle": ["floating"],
  "particleBehavior": ["dispersing", "chaotic"]
}

User Prompt: "Spawn an orbiting energy shield around my wrist"
Output:
{
  "effectName": "Orbiting Energy Shield",
  "effectType": "shield",
  "targetAnchor": "wrist",
  "materialProperties": ["energy"],
  "animationStyle": ["orbiting"],
  "lightingProperties": ["radiant"]
}

User Prompt: "Make my eyes glow with a red aura"
Output:
{
  "effectName": "Red Eye Aura",
  "effectType": "aura",
  "targetAnchor": "eyes",
  "materialProperties": ["glowing", "red"],
  "animationStyle": ["pulsing"],
  "lightingProperties": ["radiant"]
}

User Prompt: "Summon a dark matter portal"
Output:
{
  "effectName": "Dark Matter Portal",
  "effectType": "portal",
  "targetAnchor": "environment",
  "materialProperties": ["dark matter"],
  "animationStyle": ["swirling"],
  "lightingProperties": ["volumetric"]
}

User Prompt: "Attach lightning to my fingers"
Output:
{
  "effectName": "Lightning Fingers",
  "effectType": "aura",
  "targetAnchor": "fingers",
  "materialProperties": ["electric", "glowing"],
  "animationStyle": ["flickering", "dynamic"],
  "lightingProperties": ["radiant"]
}

Now, process the following prompt:
{{{prompt}}}`,
});

// Define the flow
const nlvfxPromptEffectGenerationFlow = ai.defineFlow(
  {
    name: 'nlvfxPromptEffectGenerationFlow',
    inputSchema: NLVFXPromptEffectGenerationInputSchema,
    outputSchema: NLVFXPromptEffectGenerationOutputSchema,
  },
  async (input) => {
    const { output } = await nlvfxParserPrompt(input);
    if (!output) {
      throw new Error('Failed to generate VFX effect metadata from prompt.');
    }
    return output;
  }
);

// Exported wrapper function
export async function nlvfxPromptEffectGeneration(
  input: NLVFXPromptEffectGenerationInput
): Promise<NLVFXPromptEffectGenerationOutput> {
  return nlvfxPromptEffectGenerationFlow(input);
}
