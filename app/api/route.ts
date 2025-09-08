import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    name: 'Next.js Backend API',
    version: '1.0.0',
    description: 'API-only backend built with Next.js',
    documentation: '/api/endpoints',
    healthCheck: '/api/health'
  });
}
