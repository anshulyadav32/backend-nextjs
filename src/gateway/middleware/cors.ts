import { NextRequest, NextResponse } from 'next/server';

export interface CorsConfig {
  origin: string[];
  credentials: boolean;
  methods?: string[];
  headers?: string[];
}

/**
 * CORS middleware
 */
export function corsMiddleware(config: CorsConfig) {
  return async (request: NextRequest): Promise<NextResponse | null> => {
    const origin = request.headers.get('origin');
    
    // Handle preflight requests
    if (request.method === 'OPTIONS') {
      const response = new NextResponse(null, { status: 200 });
      
      if (origin && config.origin.includes(origin)) {
        response.headers.set('Access-Control-Allow-Origin', origin);
        response.headers.set('Access-Control-Allow-Credentials', config.credentials.toString());
        response.headers.set('Access-Control-Allow-Methods', config.methods?.join(', ') || 'GET, POST, PUT, DELETE, OPTIONS');
        response.headers.set('Access-Control-Allow-Headers', config.headers?.join(', ') || 'Content-Type, Authorization, X-API-Key');
        response.headers.set('Access-Control-Max-Age', '86400'); // 24 hours
      }
      
      return response;
    }
    
    // Handle actual requests
    if (origin && config.origin.includes(origin)) {
      const response = NextResponse.next();
      response.headers.set('Access-Control-Allow-Origin', origin);
      response.headers.set('Access-Control-Allow-Credentials', config.credentials.toString());
      return response;
    }
    
    return null;
  };
}