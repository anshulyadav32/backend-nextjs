import { NextRequest, NextResponse } from 'next/server';
import { cache } from '../../lib/cache';

export interface CacheConfig {
  enabled: boolean;
  ttl: number; // Time to live in seconds
  keyPrefix: string;
  varyByHeaders: string[];
  varyByQuery: string[];
}

export class CacheMiddleware {
  private static instance: CacheMiddleware;
  private readonly defaultConfig: CacheConfig = {
    enabled: true,
    ttl: 300, // 5 minutes
    keyPrefix: 'gateway:',
    varyByHeaders: ['authorization', 'accept-language'],
    varyByQuery: ['page', 'limit', 'sort']
  };

  private constructor() {}

  public static getInstance(): CacheMiddleware {
    if (!CacheMiddleware.instance) {
      CacheMiddleware.instance = new CacheMiddleware();
    }
    return CacheMiddleware.instance;
  }

  // Generate cache key based on request
  private generateCacheKey(request: NextRequest, config: CacheConfig): string {
    const { pathname, searchParams } = new URL(request.url);
    const method = request.method;
    
    let key = `${config.keyPrefix}${method}:${pathname}`;
    
    // Add query parameters to key
    if (config.varyByQuery.length > 0) {
      const relevantParams = Array.from(searchParams.entries())
        .filter(([key]) => config.varyByQuery.includes(key))
        .sort(([a], [b]) => a.localeCompare(b));
      
      if (relevantParams.length > 0) {
        const queryString = relevantParams
          .map(([key, value]) => `${key}=${value}`)
          .join('&');
        key += `?${queryString}`;
      }
    }
    
    // Add headers to key
    if (config.varyByHeaders.length > 0) {
      const headerValues = config.varyByHeaders
        .map(header => request.headers.get(header))
        .filter(Boolean)
        .join('|');
      
      if (headerValues) {
        key += `:${headerValues}`;
      }
    }
    
    return key;
  }

  // Check if request should be cached
  private shouldCache(request: NextRequest, config: CacheConfig): boolean {
    // Only cache GET requests
    if (request.method !== 'GET') {
      return false;
    }
    
    // Don't cache requests with authorization header (user-specific)
    if (request.headers.get('authorization')) {
      return false;
    }
    
    // Don't cache requests to certain endpoints
    const pathname = new URL(request.url).pathname;
    const noCachePaths = [
      '/api/auth/',
      '/api/account/',
      '/api/gateway/stats',
      '/api/health'
    ];
    
    if (noCachePaths.some(path => pathname.startsWith(path))) {
      return false;
    }
    
    return config.enabled;
  }

  // Get cached response
  public async getCachedResponse(request: NextRequest, config: CacheConfig = this.defaultConfig): Promise<NextResponse | null> {
    if (!this.shouldCache(request, config)) {
      return null;
    }
    
    const cacheKey = this.generateCacheKey(request, config);
    
    try {
      const cachedData = await cache.get(cacheKey);
      if (!cachedData) {
        return null;
      }
      
      const { body, headers, status } = JSON.parse(cachedData);
      
      return new NextResponse(body, {
        status,
        headers: {
          ...headers,
          'X-Cache': 'HIT',
          'X-Cache-Key': cacheKey
        }
      });
    } catch (error) {
      console.error('Cache retrieval error:', error);
      return null;
    }
  }

  // Set cached response
  public async setCachedResponse(
    request: NextRequest, 
    response: NextResponse, 
    config: CacheConfig = this.defaultConfig
  ): Promise<void> {
    if (!this.shouldCache(request, config)) {
      return;
    }
    
    const cacheKey = this.generateCacheKey(request, config);
    
    try {
      const body = await response.text();
      const headers: Record<string, string> = {};
      
      response.headers.forEach((value, key) => {
        // Don't cache certain headers
        if (!['set-cookie', 'authorization'].includes(key.toLowerCase())) {
          headers[key] = value;
        }
      });
      
      const cacheData = {
        body,
        headers,
        status: response.status
      };
      
      await cache.set(cacheKey, JSON.stringify(cacheData), config.ttl);
    } catch (error) {
      console.error('Cache storage error:', error);
    }
  }

  // Invalidate cache by pattern
  public async invalidateCache(pattern: string): Promise<void> {
    try {
      await cache.delPattern(pattern);
    } catch (error) {
      console.error('Cache invalidation error:', error);
    }
  }

  // Clear all cache
  public async clearAllCache(): Promise<void> {
    try {
      await cache.delPattern(`${this.defaultConfig.keyPrefix}*`);
    } catch (error) {
      console.error('Cache clear error:', error);
    }
  }

  // Get cache statistics
  public async getCacheStats(): Promise<{
    hits: number;
    misses: number;
    keys: number;
    memory: string;
  }> {
    try {
      return await cache.getStats();
    } catch (error) {
      console.error('Cache stats error:', error);
      return {
        hits: 0,
        misses: 0,
        keys: 0,
        memory: '0MB'
      };
    }
  }
}

export const cacheMiddleware = CacheMiddleware.getInstance();
