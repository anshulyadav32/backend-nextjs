import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { gatewayConfig } from '@/gateway/config';

describe('Gateway Configuration', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe('Port Configuration', () => {
    it('should use default port when not specified', () => {
      delete process.env.GATEWAY_PORT;
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.port).toBe(3000);
    });

    it('should use environment port when specified', () => {
      process.env.GATEWAY_PORT = '8080';
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.port).toBe(8080);
    });

    it('should handle invalid port gracefully', () => {
      process.env.GATEWAY_PORT = 'invalid';
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.port).toBeNaN();
    });
  });

  describe('Host Configuration', () => {
    it('should use default host when not specified', () => {
      delete process.env.GATEWAY_HOST;
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.host).toBe('localhost');
    });

    it('should use environment host when specified', () => {
      process.env.GATEWAY_HOST = '0.0.0.0';
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.host).toBe('0.0.0.0');
    });
  });

  describe('CORS Configuration', () => {
    it('should use default CORS origins', () => {
      delete process.env.CORS_ORIGIN;
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.cors.origin).toEqual([
        'http://localhost:3000',
        'http://localhost:3001',
        'http://localhost:19006',
        'http://localhost:8080'
      ]);
    });

    it('should parse comma-separated CORS origins', () => {
      process.env.CORS_ORIGIN = 'https://app.com,https://api.app.com';
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.cors.origin).toEqual(['https://app.com', 'https://api.app.com']);
    });

    it('should handle single CORS origin', () => {
      process.env.CORS_ORIGIN = 'https://app.com';
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.cors.origin).toEqual(['https://app.com']);
    });

    it('should have credentials enabled by default', () => {
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.cors.credentials).toBe(true);
    });
  });

  describe('Rate Limit Configuration', () => {
    it('should use default rate limit settings', () => {
      delete process.env.RATE_LIMIT_WINDOW_MS;
      delete process.env.RATE_LIMIT_MAX_REQUESTS;
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.rateLimit.windowMs).toBe(900000); // 15 minutes
      expect(config.rateLimit.max).toBe(100);
      expect(config.rateLimit.skipSuccessfulRequests).toBe(false);
    });

    it('should use environment rate limit settings', () => {
      process.env.RATE_LIMIT_WINDOW_MS = '600000';
      process.env.RATE_LIMIT_MAX_REQUESTS = '50';
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.rateLimit.windowMs).toBe(600000);
      expect(config.rateLimit.max).toBe(50);
    });

    it('should handle invalid rate limit values', () => {
      process.env.RATE_LIMIT_WINDOW_MS = 'invalid';
      process.env.RATE_LIMIT_MAX_REQUESTS = 'invalid';
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.rateLimit.windowMs).toBeNaN();
      expect(config.rateLimit.max).toBeNaN();
    });
  });

  describe('Security Configuration', () => {
    it('should use default JWT secrets', () => {
      delete process.env.JWT_ACCESS_SECRET;
      delete process.env.JWT_REFRESH_SECRET;
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.security.jwtSecret).toBe('fallback-secret');
      expect(config.security.refreshSecret).toBe('fallback-refresh-secret');
    });

    it('should use environment JWT secrets', () => {
      process.env.JWT_ACCESS_SECRET = 'custom-access-secret';
      process.env.JWT_REFRESH_SECRET = 'custom-refresh-secret';
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.security.jwtSecret).toBe('custom-access-secret');
      expect(config.security.refreshSecret).toBe('custom-refresh-secret');
    });

    it('should use default bcrypt rounds', () => {
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.security.bcryptRounds).toBe(12);
    });
  });

  describe('Services Configuration', () => {
    it('should use default service URLs', () => {
      delete process.env.AUTH_SERVICE_URL;
      delete process.env.USER_SERVICE_URL;
      delete process.env.EMAIL_SERVICE_URL;
      const config = require('@/gateway/config').gatewayConfig;
      
      expect(config.services.auth.baseUrl).toBe('http://localhost:3000/api/auth');
      expect(config.services.user.baseUrl).toBe('http://localhost:3000/api/account');
      expect(config.services.email.baseUrl).toBe('http://localhost:3000/api/email');
    });

    it('should use environment service URLs', () => {
      process.env.AUTH_SERVICE_URL = 'http://auth-service:3001';
      process.env.USER_SERVICE_URL = 'http://user-service:3002';
      process.env.EMAIL_SERVICE_URL = 'http://email-service:3003';
      const config = require('@/gateway/config').gatewayConfig;
      
      expect(config.services.auth.baseUrl).toBe('http://auth-service:3001');
      expect(config.services.user.baseUrl).toBe('http://user-service:3002');
      expect(config.services.email.baseUrl).toBe('http://email-service:3003');
    });

    it('should have default timeouts', () => {
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.services.auth.timeout).toBe(10000);
      expect(config.services.user.timeout).toBe(10000);
      expect(config.services.email.timeout).toBe(15000);
    });
  });

  describe('Load Balancer Configuration', () => {
    it('should be enabled by default', () => {
      delete process.env.LOAD_BALANCER_ENABLED;
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.loadBalancer.enabled).toBe(true);
    });

    it('should use environment load balancer setting', () => {
      process.env.LOAD_BALANCER_ENABLED = 'false';
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.loadBalancer.enabled).toBe(false);
    });

    it('should use default strategy', () => {
      delete process.env.LOAD_BALANCER_STRATEGY;
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.loadBalancer.strategy).toBe('round-robin');
    });

    it('should use environment strategy', () => {
      process.env.LOAD_BALANCER_STRATEGY = 'weighted';
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.loadBalancer.strategy).toBe('weighted');
    });

    it('should use default health check interval', () => {
      delete process.env.HEALTH_CHECK_INTERVAL;
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.loadBalancer.healthCheckInterval).toBe(30000);
    });

    it('should use environment health check interval', () => {
      process.env.HEALTH_CHECK_INTERVAL = '60000';
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.loadBalancer.healthCheckInterval).toBe(60000);
    });
  });

  describe('Circuit Breaker Configuration', () => {
    it('should be enabled by default', () => {
      delete process.env.CIRCUIT_BREAKER_ENABLED;
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.circuitBreaker.enabled).toBe(true);
    });

    it('should use environment circuit breaker setting', () => {
      process.env.CIRCUIT_BREAKER_ENABLED = 'false';
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.circuitBreaker.enabled).toBe(false);
    });

    it('should use default failure threshold', () => {
      delete process.env.CIRCUIT_BREAKER_FAILURE_THRESHOLD;
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.circuitBreaker.failureThreshold).toBe(5);
    });

    it('should use environment failure threshold', () => {
      process.env.CIRCUIT_BREAKER_FAILURE_THRESHOLD = '10';
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.circuitBreaker.failureThreshold).toBe(10);
    });

    it('should use default timeout', () => {
      delete process.env.CIRCUIT_BREAKER_TIMEOUT;
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.circuitBreaker.timeout).toBe(60000);
    });

    it('should use environment timeout', () => {
      process.env.CIRCUIT_BREAKER_TIMEOUT = '120000';
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.circuitBreaker.timeout).toBe(120000);
    });

    it('should use default success threshold', () => {
      delete process.env.CIRCUIT_BREAKER_SUCCESS_THRESHOLD;
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.circuitBreaker.successThreshold).toBe(3);
    });

    it('should use environment success threshold', () => {
      process.env.CIRCUIT_BREAKER_SUCCESS_THRESHOLD = '5';
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.circuitBreaker.successThreshold).toBe(5);
    });
  });

  describe('Logging Configuration', () => {
    it('should be enabled by default', () => {
      delete process.env.LOGGING_ENABLED;
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.logging.enabled).toBe(true);
    });

    it('should use environment logging setting', () => {
      process.env.LOGGING_ENABLED = 'false';
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.logging.enabled).toBe(false);
    });

    it('should have default log level', () => {
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.logging.level).toBe('info');
    });

    it('should have default max logs', () => {
      const config = require('@/gateway/config').gatewayConfig;
      expect(config.logging.maxLogs).toBe(1000);
    });
  });

  describe('Configuration Validation', () => {
    it('should have all required properties', () => {
      const config = require('@/gateway/config').gatewayConfig;
      
      expect(config).toHaveProperty('port');
      expect(config).toHaveProperty('host');
      expect(config).toHaveProperty('cors');
      expect(config).toHaveProperty('rateLimit');
      expect(config).toHaveProperty('security');
      expect(config).toHaveProperty('services');
      expect(config).toHaveProperty('loadBalancer');
      expect(config).toHaveProperty('circuitBreaker');
      expect(config).toHaveProperty('logging');
    });

    it('should have correct CORS structure', () => {
      const config = require('@/gateway/config').gatewayConfig;
      
      expect(config.cors).toHaveProperty('origin');
      expect(config.cors).toHaveProperty('credentials');
      expect(Array.isArray(config.cors.origin)).toBe(true);
      expect(typeof config.cors.credentials).toBe('boolean');
    });

    it('should have correct rate limit structure', () => {
      const config = require('@/gateway/config').gatewayConfig;
      
      expect(config.rateLimit).toHaveProperty('windowMs');
      expect(config.rateLimit).toHaveProperty('max');
      expect(config.rateLimit).toHaveProperty('skipSuccessfulRequests');
      expect(typeof config.rateLimit.windowMs).toBe('number');
      expect(typeof config.rateLimit.max).toBe('number');
      expect(typeof config.rateLimit.skipSuccessfulRequests).toBe('boolean');
    });

    it('should have correct services structure', () => {
      const config = require('@/gateway/config').gatewayConfig;
      
      expect(config.services).toHaveProperty('auth');
      expect(config.services).toHaveProperty('user');
      expect(config.services).toHaveProperty('email');
      
      expect(config.services.auth).toHaveProperty('baseUrl');
      expect(config.services.auth).toHaveProperty('timeout');
      expect(config.services.user).toHaveProperty('baseUrl');
      expect(config.services.user).toHaveProperty('timeout');
      expect(config.services.email).toHaveProperty('baseUrl');
      expect(config.services.email).toHaveProperty('timeout');
    });
  });
});
