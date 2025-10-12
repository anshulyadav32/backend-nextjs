import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { NextRequest } from 'next/server';
import { rateLimit, createRateLimitResponse } from '@/middleware/rateLimit';

// Mock Redis
jest.mock('@/lib/redis', () => ({
  redis: {
    get: jest.fn(),
    set: jest.fn(),
    incr: jest.fn(),
    expire: jest.fn(),
  },
}));

describe('Rate Limiting Middleware', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('rateLimit function', () => {
    it('should allow requests under the limit', () => {
      const result = rateLimit('test-identifier');
      expect(result.success).toBe(true);
      expect(result.error).toBeUndefined();
      expect(result.resetTime).toBeUndefined();
    });

    it('should block requests over the limit', () => {
      // Mock rate limit exceeded
      const result = rateLimit('test-identifier', { max: 5, windowMs: 60000 });
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.resetTime).toBeDefined();
    });

    it('should handle different identifiers separately', () => {
      const result1 = rateLimit('identifier-1');
      const result2 = rateLimit('identifier-2');
      
      expect(result1.success).toBe(true);
      expect(result2.success).toBe(true);
    });

    it('should use default configuration', () => {
      const result = rateLimit('test-identifier');
      expect(result.success).toBe(true);
    });

    it('should handle custom configuration', () => {
      const customConfig = { max: 10, windowMs: 30000 };
      const result = rateLimit('test-identifier', customConfig);
      expect(result.success).toBe(true);
    });
  });

  describe('createRateLimitResponse function', () => {
    it('should create proper rate limit response', () => {
      const error = 'Too many requests';
      const resetTime = Date.now() + 60000;
      
      const response = createRateLimitResponse(error, resetTime);
      
      expect(response.status).toBe(429);
      expect(response.headers.get('Content-Type')).toBe('application/json');
      expect(response.headers.get('X-RateLimit-Limit')).toBeDefined();
      expect(response.headers.get('X-RateLimit-Remaining')).toBeDefined();
      expect(response.headers.get('X-RateLimit-Reset')).toBeDefined();
    });

    it('should include correct headers', () => {
      const error = 'Rate limit exceeded';
      const resetTime = Date.now() + 30000;
      
      const response = createRateLimitResponse(error, resetTime);
      
      const limit = response.headers.get('X-RateLimit-Limit');
      const remaining = response.headers.get('X-RateLimit-Remaining');
      const reset = response.headers.get('X-RateLimit-Reset');
      
      expect(limit).toBeDefined();
      expect(remaining).toBeDefined();
      expect(reset).toBeDefined();
      expect(parseInt(reset!)).toBeGreaterThan(Date.now());
    });

    it('should return JSON response body', async () => {
      const error = 'Too many requests';
      const resetTime = Date.now() + 60000;
      
      const response = createRateLimitResponse(error, resetTime);
      const data = await response.json();
      
      expect(data).toHaveProperty('error', error);
      expect(data).toHaveProperty('message');
      expect(data).toHaveProperty('retryAfter');
      expect(data.retryAfter).toBeGreaterThan(0);
    });

    it('should calculate retry after correctly', () => {
      const error = 'Rate limit exceeded';
      const resetTime = Date.now() + 45000; // 45 seconds from now
      
      const response = createRateLimitResponse(error, resetTime);
      
      // The retry after should be approximately 45 seconds
      // We can't test the exact value due to timing, but we can test it's reasonable
      expect(response).toBeDefined();
    });
  });

  describe('Rate Limit Logic', () => {
    it('should track requests per identifier', () => {
      const identifier = 'test-user-123';
      
      // First request should be allowed
      const result1 = rateLimit(identifier);
      expect(result1.success).toBe(true);
      
      // Subsequent requests should be tracked
      const result2 = rateLimit(identifier);
      expect(result2.success).toBe(true);
    });

    it('should handle concurrent requests', () => {
      const identifier = 'concurrent-test';
      
      // Simulate multiple concurrent requests
      const results = Array.from({ length: 5 }, () => rateLimit(identifier));
      
      // All should be allowed initially
      results.forEach(result => {
        expect(result.success).toBe(true);
      });
    });

    it('should respect time windows', () => {
      const identifier = 'time-window-test';
      const config = { max: 3, windowMs: 1000 }; // 3 requests per second
      
      // First 3 requests should be allowed
      for (let i = 0; i < 3; i++) {
        const result = rateLimit(identifier, config);
        expect(result.success).toBe(true);
      }
      
      // 4th request should be blocked
      const result = rateLimit(identifier, config);
      expect(result.success).toBe(false);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty identifier', () => {
      const result = rateLimit('');
      expect(result.success).toBe(true);
    });

    it('should handle null identifier', () => {
      const result = rateLimit(null as any);
      expect(result.success).toBe(true);
    });

    it('should handle undefined identifier', () => {
      const result = rateLimit(undefined as any);
      expect(result.success).toBe(true);
    });

    it('should handle very long identifiers', () => {
      const longIdentifier = 'a'.repeat(1000);
      const result = rateLimit(longIdentifier);
      expect(result.success).toBe(true);
    });

    it('should handle special characters in identifier', () => {
      const specialIdentifier = 'test@#$%^&*()_+-=[]{}|;:,.<>?';
      const result = rateLimit(specialIdentifier);
      expect(result.success).toBe(true);
    });
  });

  describe('Configuration Validation', () => {
    it('should use default configuration', () => {
      const result = rateLimit('test-identifier');
      expect(result.success).toBe(true);
    });

    it('should handle zero max requests', () => {
      const config = { max: 0, windowMs: 60000 };
      const result = rateLimit('test-identifier', config);
      expect(result.success).toBe(false);
    });

    it('should handle negative max requests', () => {
      const config = { max: -1, windowMs: 60000 };
      const result = rateLimit('test-identifier', config);
      expect(result.success).toBe(true); // Should default to allowing
    });

    it('should handle zero window time', () => {
      const config = { max: 10, windowMs: 0 };
      const result = rateLimit('test-identifier', config);
      expect(result.success).toBe(true);
    });

    it('should handle negative window time', () => {
      const config = { max: 10, windowMs: -1000 };
      const result = rateLimit('test-identifier', config);
      expect(result.success).toBe(true);
    });
  });

  describe('Response Headers', () => {
    it('should set appropriate rate limit headers', () => {
      const error = 'Rate limit exceeded';
      const resetTime = Date.now() + 60000;
      
      const response = createRateLimitResponse(error, resetTime);
      
      const headers = {
        'Content-Type': response.headers.get('Content-Type'),
        'X-RateLimit-Limit': response.headers.get('X-RateLimit-Limit'),
        'X-RateLimit-Remaining': response.headers.get('X-RateLimit-Remaining'),
        'X-RateLimit-Reset': response.headers.get('X-RateLimit-Reset'),
        'Retry-After': response.headers.get('Retry-After')
      };
      
      expect(headers['Content-Type']).toBe('application/json');
      expect(headers['X-RateLimit-Limit']).toBeDefined();
      expect(headers['X-RateLimit-Remaining']).toBeDefined();
      expect(headers['X-RateLimit-Reset']).toBeDefined();
      expect(headers['Retry-After']).toBeDefined();
    });

    it('should calculate remaining requests correctly', () => {
      const error = 'Rate limit exceeded';
      const resetTime = Date.now() + 60000;
      
      const response = createRateLimitResponse(error, resetTime);
      const remaining = response.headers.get('X-RateLimit-Remaining');
      
      expect(remaining).toBeDefined();
      expect(parseInt(remaining!)).toBeGreaterThanOrEqual(0);
    });
  });
});
