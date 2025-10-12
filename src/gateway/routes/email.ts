import { NextRequest, NextResponse } from 'next/server';
import { gatewayConfig } from '../config';

export async function emailRouteHandler(request: NextRequest) {
  const { pathname, searchParams } = new URL(request.url);
  const method = request.method;
  
  // Extract the email endpoint from the path
  const emailPath = pathname.replace('/api/email/', '');
  
  try {
    // Forward request to email service
    const emailServiceUrl = `${gatewayConfig.services.email.baseUrl}/${emailPath}${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
    
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'User-Agent': 'API-Gateway/1.0',
    };
    
    // Forward authorization header if present
    const authHeader = request.headers.get('authorization');
    if (authHeader) {
      headers['Authorization'] = authHeader;
    }
    
    // Forward request to email service
    const response = await fetch(emailServiceUrl, {
      method,
      headers,
      body: method !== 'GET' ? await request.text() : undefined,
    });
    
    const data = await response.text();
    
    return new NextResponse(data, {
      status: response.status,
      headers: {
        'Content-Type': 'application/json',
        'X-Service': 'email',
        'X-Gateway': 'true',
      },
    });
    
  } catch (error) {
    console.error('Email service error:', error);
    return new NextResponse(
      JSON.stringify({
        error: 'Service Unavailable',
        message: 'Email service is currently unavailable',
        service: 'email'
      }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}
