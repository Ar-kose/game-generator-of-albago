import { NextResponse } from 'next/server';

export async function GET() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  return NextResponse.json({
    status: 'ok',
    anthropicConfigured: !!apiKey && apiKey !== 'your-api-key-here',
    timestamp: new Date().toISOString(),
  });
}
