import { NextRequest, NextResponse } from 'next/server';
import { gatewayConfig } from '../config';

export function securityMiddleware(request: NextRequest) {
  const response = NextResponse.next();

  // Security headers
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');

  // HSTS header for HTTPS
  if (request.url.startsWith('https://')) {
    response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  return response;
}

export function validateRequest(request: NextRequest) {
  const contentType = request.headers.get('content-type');
  const method = request.method;

  // Validate content type for POST/PUT requests
  if ((method === 'POST' || method === 'PUT') && 
      contentType && 
      !contentType.includes('application/json') && 
      !contentType.includes('multipart/form-data')) {
    return new NextResponse(
      JSON.stringify({
        error: 'Invalid Content-Type',
        message: 'Content-Type must be application/json'
      }),
      {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }

  // Validate request size (10MB limit)
  const contentLength = request.headers.get('content-length');
  if (contentLength && parseInt(contentLength) > 10 * 1024 * 1024) {
    return new NextResponse(
      JSON.stringify({
        error: 'Request Too Large',
        message: 'Request body exceeds 10MB limit'
      }),
      {
        status: 413,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }

  return null;
}

export function sanitizeInput(input: any): any {
  if (typeof input === 'string') {
    // Basic XSS prevention
    return input
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;');
  }
  
  if (typeof input === 'object' && input !== null) {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(input)) {
      sanitized[key] = sanitizeInput(value);
    }
    return sanitized;
  }
  
  return input;
}

export function securityHandler(handler: (req: NextRequest) => Promise<NextResponse>) {
  return async (request: NextRequest) => {
    // Apply security headers
    const securityResponse = securityMiddleware(request);
    
    // Validate request
    const validationResponse = validateRequest(request);
    if (validationResponse) {
      return validationResponse;
    }

    return handler(request);
  };
}
