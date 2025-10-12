import { NextRequest, NextResponse } from 'next/server';
import { redis } from '@/lib/redis';

export interface RateLimitConfig {
  windowMs: number;
  max: number;
  skipSuccessfulRequests?: boolean;
  keyGenerator?: (request: NextRequest) => string;
}

/**
 * Rate limiter middleware
 */
export function rateLimiterMiddleware(config: RateLimitConfig) {
  return async (request: NextRequest): Promise<NextResponse | null> => {
    try {
      const key = config.keyGenerator ? config.keyGenerator(request) : `rate_limit:${request.ip || 'unknown'}`;
      const windowMs = config.windowMs;
      const max = config.max;

      // Get current count
      const current = await redis.incr(key);
      
      // Set expiration on first request
      if (current === 1) {
        await redis.expire(key, Math.ceil(windowMs / 1000));
      }

      // Check if limit exceeded
      if (current > max) {
        const ttl = await redis.get(key);
        const resetTime = ttl ? parseInt(ttl) : Math.ceil(Date.now() / 1000) + Math.ceil(windowMs / 1000);
        
        return NextResponse.json(
          {
            error: 'Too many requests',
            retryAfter: resetTime
          },
          {
            status: 429,
            headers: {
              'Retry-After': resetTime.toString(),
              'X-RateLimit-Limit': max.toString(),
              'X-RateLimit-Remaining': '0',
              'X-RateLimit-Reset': resetTime.toString()
            }
          }
        );
      }

      // Add rate limit headers
      const remaining = Math.max(0, max - current);
      const resetTime = Math.ceil(Date.now() / 1000) + Math.ceil(windowMs / 1000);

      // Add headers to response
      const response = NextResponse.next();
      response.headers.set('X-RateLimit-Limit', max.toString());
      response.headers.set('X-RateLimit-Remaining', remaining.toString());
      response.headers.set('X-RateLimit-Reset', resetTime.toString());

      return null; // Continue to next middleware/route
    } catch (error) {
      console.error('Rate limiter error:', error);
      // On error, allow request to continue
      return null;
    }
  };
}