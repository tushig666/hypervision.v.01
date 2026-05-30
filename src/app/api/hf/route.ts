import { NextRequest, NextResponse } from 'next/server';

/**
 * @fileOverview Secure Server-Side Asset Resolver for HuggingFace.
 * Protects the HUGGING_FACE_HUB_TOKEN while enabling asset discovery.
 * Hardened to provide simulated results for a wider range of VFX concepts.
 */

export async function POST(req: NextRequest) {
  try {
    const { query } = await req.json();
    const token = process.env.HUGGING_FACE_HUB_TOKEN;

    // Use simulated layer if token is missing or for rapid prototype resolution
    if (!token || token === 'your_token_here_do_not_share') {
      return NextResponse.json({ url: getSimulatedUrl(query) });
    }

    // In production, this would call the HuggingFace Models API
    const url = await resolveHfAssetUrl(query, token);
    return NextResponse.json({ url });
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

async function resolveHfAssetUrl(query: string, token: string) {
  // Placeholder for real HF Hub API integration
  return getSimulatedUrl(query);
}

function getSimulatedUrl(query: string) {
  const q = query.toLowerCase().trim();
  const HUB_MAP: Record<string, string> = {
    'duck': 'https://huggingface.co/datasets/Xenova/gltf-models/resolve/main/duck.glb',
    'car': 'https://huggingface.co/datasets/Xenova/gltf-models/resolve/main/cars/porsche_911.glb',
    'helmet': 'https://huggingface.co/datasets/Xenova/gltf-models/resolve/main/DamagedHelmet.glb',
    'avocado': 'https://huggingface.co/datasets/Xenova/gltf-models/resolve/main/Avocado.glb',
    'boombox': 'https://huggingface.co/datasets/Xenova/gltf-models/resolve/main/BoomBox.glb',
    'drone': 'https://huggingface.co/datasets/Xenova/gltf-models/resolve/main/SciFiHelmet.glb',
    'lantern': 'https://huggingface.co/datasets/Xenova/gltf-models/resolve/main/Lantern.glb',
    'crown': 'https://vazxmixjsiawhamofees.supabase.co/storage/v1/object/public/models/crown.glb',
    'sword': 'https://vazxmixjsiawhamofees.supabase.co/storage/v1/object/public/models/sword.glb',
    'shield': 'https://vazxmixjsiawhamofees.supabase.co/storage/v1/object/public/models/shield.glb'
  };

  // Fuzzy matching for simulation hub
  if (q.includes('crown')) return HUB_MAP['crown'];
  if (q.includes('sword') || q.includes('blade')) return HUB_MAP['sword'];
  if (q.includes('shield')) return HUB_MAP['shield'];
  
  return HUB_MAP[q] || null;
}
