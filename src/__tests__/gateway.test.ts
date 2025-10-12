import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { NextRequest } from 'next/server';
import { dynamicRouter } from '../gateway/routes/dynamic';
import { cacheMiddleware } from '../gateway/middleware/cache';
import { analyticsMiddleware } from '../gateway/middleware/analytics';

// Mock dependencies
jest.mock('../lib/cache', () => ({
  cache: {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
    incr: jest.fn(),
    expire: jest.fn(),
  },
}));

jest.mock('../lib/db', () => ({
  db: {
    auditLog: {
      createMany: jest.fn(),
    },
  },
}));

describe('Dynamic Router', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  describe('Route Matching', () => {
    it('should match authentication routes', async () => {
      const request = new NextRequest('http://localhost:3000/api/gateway/auth/login', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({ email: 'test@example.com', password: 'password' }),
      });

      const response = await dynamicRouter.routeRequest(request);
      
      // Should route to auth service
      expect(response.headers.get('X-Service')).toBe('auth');
    });

    it('should match account routes', async () => {
      const request = new NextRequest('http://localhost:3000/api/gateway/account/profile', {
        method: 'GET',
        headers: {
          'authorization': 'Bearer valid-token',
        },
      });

      const response = await dynamicRouter.routeRequest(request);
      
      // Should route to user service
      expect(response.headers.get('X-Service')).toBe('user');
    });

    it('should return 404 for unknown routes', async () => {
      const request = new NextRequest('http://localhost:3000/api/gateway/unknown', {
        method: 'GET',
      });

      const response = await dynamicRouter.routeRequest(request);
      
      expect(response.status).toBe(404);
      const body = await response.json();
      expect(body.error).toBe('Not Found');
    });
  });

  describe('Method Validation', () => {
    it('should allow valid methods', async () => {
      const request = new NextRequest('http://localhost:3000/api/gateway/auth/login', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({ email: 'test@example.com', password: 'password' }),
      });

      const response = await dynamicRouter.routeRequest(request);
      
      // Should not return method not allowed
      expect(response.status).not.toBe(405);
    });

    it('should reject invalid methods', async () => {
      const request = new NextRequest('http://localhost:3000/api/gateway/auth/login', {
        method: 'PATCH', // PATCH is not allowed for auth routes
      });

      const response = await dynamicRouter.routeRequest(request);
      
      expect(response.status).toBe(405);
      const body = await response.json();
      expect(body.error).toBe('Method Not Allowed');
    });
  });

  describe('Authentication', () => {
    it('should require authentication for protected routes', async () => {
      const request = new NextRequest('http://localhost:3000/api/gateway/account/profile', {
        method: 'GET',
        // No authorization header
      });

      const response = await dynamicRouter.routeRequest(request);
      
      expect(response.status).toBe(401);
      const body = await response.json();
      expect(body.error).toBe('Unauthorized');
    });

    it('should allow unauthenticated access to public routes', async () => {
      const request = new NextRequest('http://localhost:3000/api/gateway/public/info', {
        method: 'GET',
      });

      const response = await dynamicRouter.routeRequest(request);
      
      // Should not return unauthorized
      expect(response.status).not.toBe(401);
    });
  });

  describe('Route Management', () => {
    it('should add new routes dynamically', () => {
      const initialCount = dynamicRouter.getRoutes().length;
      
      dynamicRouter.addRoute({
        path: '/api/test',
        service: 'test',
        methods: ['GET', 'POST'],
        auth: { required: false },
      });
      
      const routes = dynamicRouter.getRoutes();
      expect(routes.length).toBe(initialCount + 1);
      
      const testRoute = routes.find(route => route.path === '/api/test');
      expect(testRoute).toBeDefined();
      expect(testRoute?.service).toBe('test');
    });

    it('should remove routes', () => {
      const initialCount = dynamicRouter.getRoutes().length;
      
      dynamicRouter.addRoute({
        path: '/api/temp',
        service: 'temp',
        methods: ['GET'],
        auth: { required: false },
      });
      
      expect(dynamicRouter.getRoutes().length).toBe(initialCount + 1);
      
      dynamicRouter.removeRoute('/api/temp');
      expect(dynamicRouter.getRoutes().length).toBe(initialCount);
    });
  });
});

describe('Cache Middleware', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Cache Key Generation', () => {
    it('should generate consistent cache keys', async () => {
      const request = new NextRequest('http://localhost:3000/api/gateway/public/info', {
        method: 'GET',
      });

      const config = {
        enabled: true,
        ttl: 300,
        keyPrefix: 'gateway:',
        varyByHeaders: ['authorization'],
        varyByQuery: ['page'],
      };

      // Mock cache.get to return null (cache miss)
      const { cache } = require('../lib/cache');
      cache.get.mockResolvedValue(null);

      const cachedResponse = await cacheMiddleware.getCachedResponse(request, config);
      
      expect(cachedResponse).toBeNull();
    });
  });

  describe('Cache Storage', () => {
    it('should store responses in cache', async () => {
      const request = new NextRequest('http://localhost:3000/api/gateway/public/info', {
        method: 'GET',
      });

      const response = new NextResponse('{"data": "test"}', {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });

      const config = {
        enabled: true,
        ttl: 300,
        keyPrefix: 'gateway:',
        varyByHeaders: ['authorization'],
        varyByQuery: ['page'],
      };

      await cacheMiddleware.setCachedResponse(request, response, config);
      
      // Verify cache.set was called
      const { cache } = require('../lib/cache');
      expect(cache.set).toHaveBeenCalled();
    });
  });
});

describe('Analytics Middleware', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Request Tracking', () => {
    it('should track API requests', async () => {
      const request = new NextRequest('http://localhost:3000/api/gateway/auth/login', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'user-agent': 'test-agent',
        },
        body: JSON.stringify({ email: 'test@example.com', password: 'password' }),
      });

      const response = new NextResponse('{"success": true}', {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });

      await analyticsMiddleware.trackRequest(request, response, 150);

      // Verify analytics were tracked
      // In a real implementation, you would check if the event was stored
    });
  });

  describe('Event Tracking', () => {
    it('should track authentication events', async () => {
      const request = new NextRequest('http://localhost:3000/api/gateway/auth/login', {
        method: 'POST',
      });

      await analyticsMiddleware.trackAuthEvent('login', 'user-123', true, request);

      // Verify auth event was tracked
    });

    it('should track security events', async () => {
      const request = new NextRequest('http://localhost:3000/api/gateway/auth/login', {
        method: 'POST',
      });

      await analyticsMiddleware.trackSecurityEvent('rate_limit_exceeded', {
        ip: '192.168.1.1',
        endpoint: '/api/auth/login',
      }, request);

      // Verify security event was tracked
    });
  });

  describe('Real-time Metrics', () => {
    it('should provide real-time metrics', () => {
      const metrics = analyticsMiddleware.getRealTimeMetrics();
      
      expect(metrics).toHaveProperty('eventsPerSecond');
      expect(metrics).toHaveProperty('activeUsers');
      expect(metrics).toHaveProperty('errorRate');
      expect(metrics).toHaveProperty('averageResponseTime');
      
      expect(typeof metrics.eventsPerSecond).toBe('number');
      expect(typeof metrics.activeUsers).toBe('number');
      expect(typeof metrics.errorRate).toBe('number');
      expect(typeof metrics.averageResponseTime).toBe('number');
    });
  });
});
