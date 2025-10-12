import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { NextRequest } from 'next/server';
import { authenticateToken, createAuthResponse } from '@/middleware/auth';

// Mock JWT functions
jest.mock('@/lib/jwt', () => ({
  verifyAccessToken: jest.fn(),
}));

// Mock database
jest.mock('@/lib/db', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
    }
  }
}));

import { verifyAccessToken } from '@/lib/jwt';
import { prisma } from '@/lib/db';

describe('Auth Middleware Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('authenticateToken', () => {
    it('should authenticate valid token', async () => {
      const mockUser = {
        id: 'user123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
        isEmailVerified: true,
        is2FAEnabled: false,
        emails: [{ email: 'test@example.com', isPrimary: true, isVerified: true }],
        passwords: [{ hash: 'hashed' }],
        passkeys: [],
        createdAt: new Date(),
        updatedAt: new Date()
      };

      (verifyAccessToken as jest.Mock).mockReturnValue({
        userId: 'user123',
        email: 'test@example.com',
        role: 'user'
      });

      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);

      const request = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'authorization': 'Bearer valid-token'
        }
      });

      const result = await authenticateToken(request);

      expect(result.success).toBe(true);
      expect(result.user).toBeDefined();
      expect(result.token).toBeDefined();
    });

    it('should reject request without token', async () => {
      const request = new NextRequest('http://localhost:3000/api/test');

      const result = await authenticateToken(request);

      expect(result.success).toBe(false);
      expect(result.error).toBe('No token provided');
    });

    it('should reject request with invalid token format', async () => {
      const request = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'authorization': 'InvalidFormat'
        }
      });

      const result = await authenticateToken(request);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid token format');
    });

    it('should reject request with invalid token', async () => {
      (verifyAccessToken as jest.Mock).mockReturnValue(null);

      const request = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'authorization': 'Bearer invalid-token'
        }
      });

      const result = await authenticateToken(request);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid token');
    });

    it('should handle database errors gracefully', async () => {
      (verifyAccessToken as jest.Mock).mockReturnValue({
        userId: 'user123',
        email: 'test@example.com',
        role: 'user'
      });

      // Mock database error
      (prisma.user.findUnique as jest.Mock).mockRejectedValue(new Error('Database error'));

      const request = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'authorization': 'Bearer valid-token'
        }
      });

      const result = await authenticateToken(request);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Authentication failed');
    });
  });

  describe('createAuthResponse', () => {
    it('should create proper auth response', () => {
      const mockUser = {
        id: 'user123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
        isEmailVerified: true,
        is2FAEnabled: false,
        emails: [{ email: 'test@example.com', isPrimary: true, isVerified: true }],
        passwords: [{ hash: 'hashed' }],
        passkeys: [],
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const mockToken = {
        userId: 'user123',
        email: 'test@example.com',
        role: 'user'
      };

      const result = createAuthResponse(mockUser, mockToken);

      expect(result.success).toBe(true);
      expect(result.user).toBeDefined();
      expect(result.user.id).toBe('user123');
      expect(result.user.primaryEmail).toBe('test@example.com');
      expect(result.user.firstName).toBe('John');
      expect(result.user.lastName).toBe('Doe');
      expect(result.user.hasPassword).toBe(true);
      expect(result.token).toBeDefined();
      expect(result.payload).toBeDefined();
    });

    it('should handle user without emails', () => {
      const mockUser = {
        id: 'user123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
        isEmailVerified: true,
        is2FAEnabled: false,
        emails: [],
        passwords: [],
        passkeys: [],
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const mockToken = {
        userId: 'user123',
        email: 'test@example.com',
        role: 'user'
      };

      const result = createAuthResponse(mockUser, mockToken);

      expect(result.success).toBe(true);
      expect(result.user.primaryEmail).toBe('test@example.com');
      expect(result.user.hasPassword).toBe(false);
    });
  });
});
