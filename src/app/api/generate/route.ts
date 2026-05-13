import { NextRequest, NextResponse } from 'next/server';
import { generateGamePackage, refineGamePackage } from '@/lib/agent';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { prompt, action, currentPackage, feedback } = body;

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey || apiKey === 'your-api-key-here') {
      return NextResponse.json(
        { success: false, error: 'ANTHROPIC_API_KEY tanımlanmamış. .env.local dosyasını kontrol edin.' },
        { status: 500 }
      );
    }

    if (action === 'refine' && currentPackage && feedback) {
      const result = await refineGamePackage(
        JSON.stringify(currentPackage),
        feedback,
        apiKey
      );
      return NextResponse.json(result);
    }

    if (!prompt) {
      return NextResponse.json(
        { success: false, error: 'prompt zorunludur' },
        { status: 400 }
      );
    }

    const result = await generateGamePackage(prompt, apiKey);
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: `Sunucu hatası: ${error.message}` },
      { status: 500 }
    );
  }
}
