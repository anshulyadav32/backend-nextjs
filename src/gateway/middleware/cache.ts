import { NextRequest, NextResponse } from 'next/server';
import { cache } from '@/lib/cache';

export interface CacheConfig {
  enabled: boolean;
  ttl: number;
  keyGenerator?: (request: NextRequest) => string;
}

/**
 * Cache middleware
 */
export function cacheMiddleware(config: CacheConfig) {
  return async (request: NextRequest): Promise<NextResponse | null> => {
    if (!config.enabled || request.method !== 'GET') {
      return null;
    }

    try {
      const key = config.keyGenerator ? config.keyGenerator(request) : `cache:${request.url}`;
      const cached = await cache.get(key);
      
      if (cached) {
        return NextResponse.json(JSON.parse(cached), {
          headers: {
            'X-Cache': 'HIT',
            'X-Cache-Key': key
          }
        });
      }

      return null;
    } catch (error) {
      console.error('Cache middleware error:', error);
      return null;
    }
  };
}