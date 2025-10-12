import { NextRequest, NextResponse } from 'next/server';
import { gatewayConfig } from '../config';

export async function accountRouteHandler(request: NextRequest) {
  const { pathname, searchParams } = new URL(request.url);
  const method = request.method;
  
  // Extract the account endpoint from the path
  const accountPath = pathname.replace('/api/account/', '');
  
  try {
    // Forward request to user service
    const userServiceUrl = `${gatewayConfig.services.user.baseUrl}/${accountPath}${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
    
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'User-Agent': 'API-Gateway/1.0',
    };
    
    // Forward authorization header if present
    const authHeader = request.headers.get('authorization');
    if (authHeader) {
      headers['Authorization'] = authHeader;
    }
    
    // Forward request to user service
    const response = await fetch(userServiceUrl, {
      method,
      headers,
      body: method !== 'GET' ? await request.text() : undefined,
    });
    
    const data = await response.text();
    
    return new NextResponse(data, {
      status: response.status,
      headers: {
        'Content-Type': 'application/json',
        'X-Service': 'account',
        'X-Gateway': 'true',
      },
    });
    
  } catch (error) {
    console.error('Account service error:', error);
    return new NextResponse(
      JSON.stringify({
        error: 'Service Unavailable',
        message: 'Account service is currently unavailable',
        service: 'account'
      }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}
