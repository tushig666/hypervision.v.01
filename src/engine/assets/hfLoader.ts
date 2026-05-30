'use client';

/**
 * @fileOverview Secure Client-Side Proxy for HuggingFace Assets.
 * Communicates with /api/hf to resolve assets without exposing tokens.
 */

class HFLoader {
  private static instance: HFLoader;
  private cache: Map<string, string> = new Map();

  private constructor() {}

  public static getInstance(): HFLoader {
    if (!HFLoader.instance) {
      HFLoader.instance = new HFLoader();
    }
    return HFLoader.instance;
  }

  /**
   * Proxies the search request to our secure backend API route.
   */
  public async search(query: string): Promise<string | null> {
    const q = query.toLowerCase().trim();

    if (this.cache.has(q)) {
      return this.cache.get(q)!;
    }

    try {
      const response = await fetch('/api/hf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });

      if (!response.ok) throw new Error('HF Proxy unavailable');

      const data = await response.json();
      
      if (data.url) {
        this.cache.set(q, data.url);
        return data.url;
      }
      
      return null;
    } catch (err) {
      console.error('HF_LOAD_ERROR:', err);
      return null;
    }
  }
}

export const hfLoader = HFLoader.getInstance();
