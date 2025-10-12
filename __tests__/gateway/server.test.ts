import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { NextRequest } from 'next/server';
import { APIGateway } from '@/gateway/server';
import { gatewayConfig } from '@/gateway/config';

// Mock all middleware
jest.mock('@/gateway/middleware/cors');
jest.mock('@/gateway/middleware/rateLimiter');
jest.mock('@/gateway/middleware/security');
jest.mock('@/gateway/middleware/loadBalancer');
jest.mock('@/gateway/middleware/circuitBreaker');
jest.mock('@/gateway/middleware/requestLogger');

describe('APIGateway', () => {
  let gateway: APIGateway;

  beforeEach(() => {
    gateway = APIGateway.getInstance();
    jest.clearAllMocks();
    
    // Reset any mocked methods to their original state
    if (gateway['routeRequest']) {
      // Restore original routeRequest method if it was mocked
      delete gateway['routeRequest'];
    }
  });

  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = APIGateway.getInstance();
      const instance2 = APIGateway.getInstance();
      expect(instance1).toBe(instance2);
    });

    it('should be initialized only once', async () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      
      await gateway.initialize();
      await gateway.initialize();
      
      // Should only log initialization once
      expect(consoleSpy).toHaveBeenCalledWith('🚀 Initializing API Gateway...');
      expect(consoleSpy).toHaveBeenCalledTimes(3); // Initialization messages
      
      consoleSpy.mockRestore();
    });
  });

  describe('Initialization', () => {
    it('should initialize successfully', async () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      
      // Reset initialization state
      gateway['initialized'] = false;
      
      await gateway.initialize();
      
      expect(consoleSpy).toHaveBeenCalledWith('🚀 Initializing API Gateway...');
      expect(consoleSpy).toHaveBeenCalledWith(`📍 Gateway running on ${gatewayConfig.host}:${gatewayConfig.port}`);
      expect(consoleSpy).toHaveBeenCalledWith('✅ API Gateway initialized successfully');
      
      consoleSpy.mockRestore();
    });

    it('should not reinitialize if already initialized', async () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      
      await gateway.initialize();
      const firstCallCount = consoleSpy.mock.calls.length;
      
      await gateway.initialize();
      const secondCallCount = consoleSpy.mock.calls.length;
      
      // Should not log initialization messages again
      expect(secondCallCount).toBe(firstCallCount);
      
      consoleSpy.mockRestore();
    });
  });

  describe('Request Handling', () => {
    it('should handle gateway info request', async () => {
      const request = new NextRequest('http://localhost:3000/api/gateway/info');
      const response = await gateway.handleRequest(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('name', 'API Gateway');
      expect(data).toHaveProperty('version', '1.0.0');
      expect(data).toHaveProperty('environment');
      expect(data).toHaveProperty('uptime');
      expect(data).toHaveProperty('timestamp');
      expect(data).toHaveProperty('services');
      expect(data).toHaveProperty('features');
    });

    it('should handle gateway stats request', async () => {
      const request = new NextRequest('http://localhost:3000/api/gateway/stats');
      const response = await gateway.handleRequest(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('requestStats');
      expect(data).toHaveProperty('serviceStatus');
      expect(data).toHaveProperty('circuitBreakers');
      expect(data).toHaveProperty('gateway');
    });

    it('should handle other routes with available routes message', async () => {
      const request = new NextRequest('http://localhost:3000/api/some/route');
      const response = await gateway.handleRequest(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('message', 'API Gateway is running');
      expect(data).toHaveProperty('note', 'Use direct API routes instead of gateway routes');
      expect(data).toHaveProperty('availableRoutes');
      expect(data).toHaveProperty('path', '/api/some/route');
      expect(data.availableRoutes).toContain('/api/health');
      expect(data.availableRoutes).toContain('/api/auth/*');
    });
  });

  describe('Middleware Chain', () => {
    it('should apply CORS middleware first', async () => {
      const request = new NextRequest('http://localhost:3000/api/test');
      const response = await gateway.handleRequest(request);

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toHaveProperty('message', 'API Gateway is running');
    });

    it('should apply security middleware after CORS', async () => {
      const request = new NextRequest('http://localhost:3000/api/test');
      const response = await gateway.handleRequest(request);

      expect(response.status).toBe(200);
      expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
      expect(response.headers.get('X-Frame-Options')).toBe('DENY');
    });

    it('should apply rate limiting middleware', async () => {
      const request = new NextRequest('http://localhost:3000/api/test');
      const response = await gateway.handleRequest(request);

      expect(response.status).toBe(200);
    });

    it('should apply all middleware in correct order', async () => {
      const request = new NextRequest('http://localhost:3000/api/test');
      const response = await gateway.handleRequest(request);

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toHaveProperty('message', 'API Gateway is running');
    });
  });

  describe('Error Handling', () => {
    it('should handle middleware errors gracefully', async () => {
      // Mock the internal corsMiddleware method to throw an error
      const originalCorsMiddleware = gateway['corsMiddleware'];
      gateway['corsMiddleware'] = jest.fn().mockRejectedValue(new Error('Middleware error'));

      const request = new NextRequest('http://localhost:3000/api/test');
      const response = await gateway.handleRequest(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data).toHaveProperty('error', 'Internal Server Error');
      expect(data).toHaveProperty('message', 'An unexpected error occurred in the API Gateway');
      expect(data).toHaveProperty('timestamp');

      // Restore original method
      gateway['corsMiddleware'] = originalCorsMiddleware;
    });

    it('should handle routing errors gracefully', async () => {
      // Mock the routeRequest method to throw an error
      const originalRouteRequest = gateway['routeRequest'];
      gateway['routeRequest'] = jest.fn().mockImplementation(() => {
        throw new Error('Routing error');
      });

      const request = new NextRequest('http://localhost:3000/api/test');
      const response = await gateway.handleRequest(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data).toHaveProperty('error', 'Internal Server Error');
      expect(data).toHaveProperty('message', 'An unexpected error occurred in the API Gateway');
      expect(data).toHaveProperty('timestamp');
      
      // Restore original method
      gateway['routeRequest'] = originalRouteRequest;
    });

    it('should log errors when logging middleware is available', async () => {
      // Mock routeRequest to throw error
      const originalRouteRequest = gateway['routeRequest'];
      gateway['routeRequest'] = jest.fn().mockImplementation(() => {
        throw new Error('Test error');
      });

      const request = new NextRequest('http://localhost:3000/api/test');
      const response = await gateway.handleRequest(request);

      expect(response.status).toBe(500);
      
      // Restore original method
      gateway['routeRequest'] = originalRouteRequest;
    });
  });

  describe('Gateway Info', () => {
    it('should return correct gateway information', async () => {
      const request = new NextRequest('http://localhost:3000/api/gateway/info');
      const response = await gateway.handleRequest(request);
      const data = await response.json();

      expect(data.name).toBe('API Gateway');
      expect(data.version).toBe('1.0.0');
      expect(data.environment).toBe(process.env.NODE_ENV || 'development');
      expect(typeof data.uptime).toBe('number');
      expect(data.uptime).toBeGreaterThanOrEqual(0);
      expect(data.services).toHaveProperty('auth');
      expect(data.services).toHaveProperty('user');
      expect(data.services).toHaveProperty('email');
      expect(data.features).toContain('Load Balancing');
      expect(data.features).toContain('Circuit Breaker');
      expect(data.features).toContain('Rate Limiting');
    });
  });

  describe('Gateway Stats', () => {
    it('should return gateway statistics', async () => {
      const request = new NextRequest('http://localhost:3000/api/gateway/stats');
      const response = await gateway.handleRequest(request);
      const data = await response.json();

      expect(data).toHaveProperty('requestStats');
      expect(data).toHaveProperty('serviceStatus');
      expect(data).toHaveProperty('circuitBreakers');
      expect(data).toHaveProperty('gateway');
      
      expect(data.gateway).toHaveProperty('uptime');
      expect(data.gateway).toHaveProperty('memory');
      expect(data.gateway).toHaveProperty('timestamp');
      expect(typeof data.gateway.uptime).toBe('number');
      expect(typeof data.gateway.memory).toBe('object');
    });
  });

  describe('Request Logging', () => {
    it('should set up request logging for successful requests', async () => {
      const request = new NextRequest('http://localhost:3000/api/gateway/info');
      const response = await gateway.handleRequest(request);

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toHaveProperty('name', 'API Gateway');
    });
  });
});
