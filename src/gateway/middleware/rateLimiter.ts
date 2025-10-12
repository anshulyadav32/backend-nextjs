import { NextRequest, NextResponse } from 'next/server';
import { gatewayConfig } from '../config';
import { cache } from '../../lib/cache';

export async function rateLimitMiddleware(request: NextRequest) {
  const clientId = getClientIdentifier(request);
  const windowMs = gatewayConfig.rateLimit.windowMs;
  const maxRequests = gatewayConfig.rateLimit.max;

  try {
    const rateLimitResult = await cache.checkRateLimit(
      clientId,
      maxRequests,
      windowMs
    );

    if (!rateLimitResult.allowed) {
      return new NextResponse(
        JSON.stringify({
          error: 'Too Many Requests',
          message: 'Rate limit exceeded. Please try again later.',
          retryAfter: Math.ceil((rateLimitResult.resetTime - Date.now()) / 1000)
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': Math.ceil((rateLimitResult.resetTime - Date.now()) / 1000).toString()),
            'X-RateLimit-Limit': maxRequests.toString(),
            'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
            'X-RateLimit-Reset': new Date(rateLimitResult.resetTime).toISOString()
          }
        }
      );
    }

    return null; // No rate limit violation
  } catch (error) {
    console.error('Rate limiting error:', error);
    // Allow request to proceed if Redis is down
    return null;
  }
}

function getClientIdentifier(request: NextRequest): string {
  // Use IP address as primary identifier
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0] : 
             request.headers.get('x-real-ip') || 
             'unknown';
  
  // Add user agent for additional uniqueness
  const userAgent = request.headers.get('user-agent') || 'unknown';
  
  return `${ip}-${userAgent}`;
}

export function rateLimitHandler(handler: (req: NextRequest) => Promise<NextResponse>) {
  return async (request: NextRequest) => {
    const rateLimitResponse = rateLimitMiddleware(request);
    if (rateLimitResponse) {
      return rateLimitResponse;
    }
    return handler(request);
  };
}
