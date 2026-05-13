import { NextResponse } from 'next/server';

export async function GET() {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  return NextResponse.json({
    status: 'ok',
    deepseekConfigured: !!apiKey && apiKey !== 'your-api-key-here',
    timestamp: new Date().toISOString(),
  });
}
