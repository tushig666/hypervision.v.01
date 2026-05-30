import { NextResponse } from 'next/server';

/**
 * @fileOverview HuggingFace API Connectivity Diagnostic Endpoint.
 * Tests authentication, connectivity, and model filtering for the 3D pipeline.
 */

export async function GET() {
  const token = process.env.HUGGINGFACE_API_KEY;

  console.log('[HF_DIAGNOSTIC] Init Connectivity Test');
  console.log('[HF_DIAGNOSTIC] Auth Check - Token Present:', !!token);

  if (!token) {
    return NextResponse.json({ 
      error: 'HUGGINGFACE_API_KEY is undefined in environment.',
      status: 'FAILED_AUTH'
    }, { status: 500 });
  }

  try {
    // We search for 'crown' as it's a core concept in our semantic map
    const url = 'https://huggingface.co/api/models?search=crown&filter=3d';
    
    const startTime = Date.now();
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      next: { revalidate: 0 } // Bypass cache for diagnostics
    });
    const duration = Date.now() - startTime;

    console.log(`[HF_DIAGNOSTIC] Fetch Complete. Status: ${response.status} (${duration}ms)`);

    if (!response.ok) {
      const errorBody = await response.text();
      console.error(`[HF_DIAGNOSTIC] API Error Body:`, errorBody);
      
      return NextResponse.json({
        success: false,
        status: response.status,
        message: 'HuggingFace API rejected the request',
        details: errorBody
      }, { status: response.status });
    }

    const data = await response.json();
    const isArray = Array.isArray(data);
    const count = isArray ? data.length : 0;

    console.log(`[HF_DIAGNOSTIC] Payload received. Items: ${count}`);

    return NextResponse.json({
      success: true,
      status: 'CONNECTED',
      latency: `${duration}ms`,
      resultsCount: count,
      dataPreview: data.slice(0, 3) // Return top results for verification
    });

  } catch (error: any) {
    console.error('[HF_DIAGNOSTIC] Critical Failure:', error);
    return NextResponse.json({
      success: false,
      message: 'Network or internal execution failure',
      error: error.message
    }, { status: 500 });
  }
}
