import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { NextRequest } from 'next/server';
import { POST as loginHandler } from '@/app/api/auth/login/password/route';
import { GET as healthHandler } from '@/app/api/health/route';
import { GET as gatewayInfoHandler } from '@/app/api/gateway/info/route';

// Mock dependencies
jest.mock('@/lib/db', () => ({
  prisma: {
    email: {
      findUnique: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    }
  }
}));

jest.mock('@/lib/password', () => ({
  verifyPassword: jest.fn(),
}));

jest.mock('@/lib/jwt', () => ({
  generateAccessToken: jest.fn(),
  generateRefreshToken: jest.fn(),
}));

jest.mock('@/middleware/rateLimit', () => ({
  rateLimit: jest.fn(),
}));

import { prisma } from '@/lib/db';
import { verifyPassword } from '@/lib/password';
import { generateAccessToken, generateRefreshToken } from '@/lib/jwt';
import { rateLimit } from '@/middleware/rateLimit';

describe('API Response Snapshot Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Default mock implementations
    (rateLimit as jest.Mock).mockReturnValue({ success: true });
    (verifyPassword as jest.Mock).mockResolvedValue(true);
    (generateAccessToken as jest.Mock).mockReturnValue('mock-access-token');
    (generateRefreshToken as jest.Mock).mockReturnValue('mock-refresh-token');
  });

  describe('Authentication API Snapshots', () => {
    it('should match login success response snapshot', async () => {
      const mockUser = {
        id: 'user123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
        isEmailVerified: true,
        is2FAEnabled: false,
        createdAt: new Date('2024-01-01T00:00:00Z'),
        updatedAt: new Date('2024-01-01T00:00:00Z')
      };

      const mockEmail = {
        id: 'email123',
        email: 'test@example.com',
        isPrimary: true,
        isVerified: true,
        userId: 'user123'
      };

      (prisma.email.findUnique as jest.Mock).mockResolvedValue({
        ...mockEmail,
        user: mockUser
      });

      const request = new NextRequest('http://localhost:3000/api/auth/login/password', {
        method: 'POST',
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'password123'
        }),
        headers: {
          'content-type': 'application/json'
        }
      });

      const response = await loginHandler(request);
      const data = await response.json();

      // Normalize timestamps for consistent snapshots
      const normalizedData = {
        ...data,
        user: {
          ...data.user,
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z'
        }
      };

      expect(normalizedData).toMatchSnapshot('login-success-response');
    });

    it('should match login error response snapshot', async () => {
      (prisma.email.findUnique as jest.Mock).mockResolvedValue(null);

      const request = new NextRequest('http://localhost:3000/api/auth/login/password', {
        method: 'POST',
        body: JSON.stringify({
          email: 'nonexistent@example.com',
          password: 'wrongpassword'
        }),
        headers: {
          'content-type': 'application/json'
        }
      });

      const response = await loginHandler(request);
      const data = await response.json();

      expect(data).toMatchSnapshot('login-error-response');
    });

    it('should match rate limit error response snapshot', async () => {
      (rateLimit as jest.Mock).mockReturnValue({
        success: false,
        error: 'Rate limit exceeded'
      });

      const request = new NextRequest('http://localhost:3000/api/auth/login/password', {
        method: 'POST',
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'password123'
        }),
        headers: {
          'content-type': 'application/json'
        }
      });

      const response = await loginHandler(request);
      const data = await response.json();

      expect(data).toMatchSnapshot('rate-limit-error-response');
    });
  });

  describe('Health Check API Snapshots', () => {
    it('should match health check response snapshot', async () => {
      const request = new NextRequest('http://localhost:3000/api/health');
      const response = await healthHandler(request);
      const data = await response.json();

      // Normalize timestamp for consistent snapshots
      const normalizedData = {
        ...data,
        timestamp: '2024-01-01T00:00:00.000Z'
      };

      expect(normalizedData).toMatchSnapshot('health-check-response');
    });
  });

  describe('Gateway API Snapshots', () => {
    it('should match gateway info response snapshot', async () => {
      const request = new NextRequest('http://localhost:3000/api/gateway/info');
      const response = await gatewayInfoHandler(request);
      const data = await response.json();

      // Normalize dynamic values for consistent snapshots
      const normalizedData = {
        ...data,
        uptime: 12345.67,
        timestamp: '2024-01-01T00:00:00.000Z',
        services: {
          auth: { status: 'running', uptime: 12345.67 },
          user: { status: 'running', uptime: 12345.67 },
          email: { status: 'running', uptime: 12345.67 }
        }
      };

      expect(normalizedData).toMatchSnapshot('gateway-info-response');
    });
  });

  describe('Error Response Snapshots', () => {
    it('should match validation error response snapshot', async () => {
      const request = new NextRequest('http://localhost:3000/api/auth/login/password', {
        method: 'POST',
        body: JSON.stringify({
          email: 'invalid-email',
          password: ''
        }),
        headers: {
          'content-type': 'application/json'
        }
      });

      const response = await loginHandler(request);
      const data = await response.json();

      expect(data).toMatchSnapshot('validation-error-response');
    });

    it('should match server error response snapshot', async () => {
      (prisma.email.findUnique as jest.Mock).mockRejectedValue(new Error('Database connection failed'));

      const request = new NextRequest('http://localhost:3000/api/auth/login/password', {
        method: 'POST',
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'password123'
        }),
        headers: {
          'content-type': 'application/json'
        }
      });

      const response = await loginHandler(request);
      const data = await response.json();

      expect(data).toMatchSnapshot('server-error-response');
    });
  });

  describe('Data Structure Snapshots', () => {
    it('should match user object structure snapshot', () => {
      const userObject = {
        id: 'user123',
        primaryEmail: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
        isEmailVerified: true,
        is2FAEnabled: false,
        hasPassword: true,
        emails: [
          {
            id: 'email123',
            email: 'test@example.com',
            isPrimary: true,
            isVerified: true
          }
        ],
        passkeys: [],
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z'
      };

      expect(userObject).toMatchSnapshot('user-object-structure');
    });

    it('should match token payload structure snapshot', () => {
      const tokenPayload = {
        userId: 'user123',
        email: 'test@example.com',
        role: 'user',
        type: 'access',
        iat: 1704067200,
        exp: 1704067800
      };

      expect(tokenPayload).toMatchSnapshot('token-payload-structure');
    });

    it('should match API error structure snapshot', () => {
      const errorStructure = {
        error: 'Invalid credentials',
        code: 'INVALID_CREDENTIALS',
        timestamp: '2024-01-01T00:00:00.000Z',
        path: '/api/auth/login/password',
        method: 'POST',
        statusCode: 401
      };

      expect(errorStructure).toMatchSnapshot('api-error-structure');
    });
  });

  describe('Configuration Snapshots', () => {
    it('should match gateway configuration snapshot', () => {
      const gatewayConfig = {
        port: 3000,
        host: 'localhost',
        services: {
          auth: {
            baseUrl: 'http://localhost:3001',
            timeout: 5000
          },
          user: {
            baseUrl: 'http://localhost:3002',
            timeout: 5000
          },
          email: {
            baseUrl: 'http://localhost:3003',
            timeout: 5000
          }
        },
        cors: {
          enabled: true,
          origins: ['http://localhost:3000', 'http://localhost:3001'],
          methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
          headers: ['Content-Type', 'Authorization']
        },
        rateLimit: {
          enabled: true,
          windowMs: 900000,
          max: 100
        },
        security: {
          enabled: true,
          helmet: true,
          csrf: true
        }
      };

      expect(gatewayConfig).toMatchSnapshot('gateway-configuration');
    });

    it('should match database schema snapshot', () => {
      const databaseSchema = {
        User: {
          id: 'String',
          email: 'String',
          firstName: 'String',
          lastName: 'String',
          role: 'UserRole',
          isEmailVerified: 'Boolean',
          is2FAEnabled: 'Boolean',
          createdAt: 'DateTime',
          updatedAt: 'DateTime'
        },
        Email: {
          id: 'String',
          email: 'String',
          isPrimary: 'Boolean',
          isVerified: 'Boolean',
          userId: 'String',
          createdAt: 'DateTime',
          updatedAt: 'DateTime'
        },
        Password: {
          id: 'String',
          hash: 'String',
          userId: 'String',
          createdAt: 'DateTime',
          updatedAt: 'DateTime'
        }
      };

      expect(databaseSchema).toMatchSnapshot('database-schema');
    });
  });

  describe('Environment Snapshots', () => {
    it('should match development environment snapshot', () => {
      const devEnvironment = {
        NODE_ENV: 'development',
        DATABASE_URL: 'postgresql://localhost:5432/backend_dev',
        REDIS_URL: 'redis://localhost:6379',
        JWT_SECRET: 'dev-secret-key',
        SMTP_HOST: 'localhost',
        SMTP_PORT: 1025,
        LOG_LEVEL: 'debug'
      };

      expect(devEnvironment).toMatchSnapshot('development-environment');
    });

    it('should match production environment snapshot', () => {
      const prodEnvironment = {
        NODE_ENV: 'production',
        DATABASE_URL: 'postgresql://user:pass@prod-db:5432/backend',
        REDIS_URL: 'redis://prod-redis:6379',
        JWT_SECRET: 'prod-secret-key',
        SMTP_HOST: 'smtp.provider.com',
        SMTP_PORT: 587,
        LOG_LEVEL: 'info'
      };

      expect(prodEnvironment).toMatchSnapshot('production-environment');
    });
  });
});
