import { NextRequest, NextResponse } from 'next/server';
import { gatewayConfig } from '../config';

export async function authRouteHandler(request: NextRequest) {
  const { pathname, searchParams } = new URL(request.url);
  const method = request.method;
  
  // Extract the auth endpoint from the path
  const authPath = pathname.replace('/api/auth/', '');
  
  try {
    // Forward request to auth service
    const authServiceUrl = `${gatewayConfig.services.auth.baseUrl}/${authPath}${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
    
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'User-Agent': 'API-Gateway/1.0',
    };
    
    // Forward authorization header if present
    const authHeader = request.headers.get('authorization');
    if (authHeader) {
      headers['Authorization'] = authHeader;
    }
    
    // Forward request to auth service
    const response = await fetch(authServiceUrl, {
      method,
      headers,
      body: method !== 'GET' ? await request.text() : undefined,
    });
    
    const data = await response.text();
    
    return new NextResponse(data, {
      status: response.status,
      headers: {
        'Content-Type': 'application/json',
        'X-Service': 'auth',
        'X-Gateway': 'true',
      },
    });
    
  } catch (error) {
    console.error('Auth service error:', error);
    return new NextResponse(
      JSON.stringify({
        error: 'Service Unavailable',
        message: 'Authentication service is currently unavailable',
        service: 'auth'
      }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}
