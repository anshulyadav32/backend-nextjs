import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { NextRequest } from 'next/server';
import { authenticateToken, createAuthResponse, authMiddleware } from '@/middleware/auth';
import { verifyAccessToken } from '@/lib/jwt';
import { prisma } from '@/lib/db';

// Mock dependencies
jest.mock('@/lib/jwt');
jest.mock('@/lib/db');

describe('Auth Middleware', () => {
  const mockUser = {
    id: 'test-user-id',
    primaryEmail: 'test@example.com',
    firstName: 'Test',
    lastName: 'User',
    emails: [
      {
        id: 'email-1',
        email: 'test@example.com',
        isVerified: true,
        isPrimary: true
      }
    ],
    passwords: [{
      id: 'password-1',
      passwordHash: 'hashed-password'
    }],
    passkeys: [
      {
        id: 'passkey-1',
        name: 'Test Passkey',
        createdAt: new Date(),
        lastUsed: new Date()
      }
    ]
  };

  const mockPayload = {
    userId: 'test-user-id',
    email: 'test@example.com',
    type: 'access' as const
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('authenticateToken', () => {
    it('should authenticate valid token', async () => {
      const mockVerifyAccessToken = verifyAccessToken as jest.MockedFunction<typeof verifyAccessToken>;
      const mockPrisma = prisma as jest.Mocked<typeof prisma>;
      
      mockVerifyAccessToken.mockReturnValue(mockPayload);
      mockPrisma.user.findUnique.mockResolvedValue(mockUser as any);

      const request = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'authorization': 'Bearer valid-token'
        }
      });

      const result = await authenticateToken(request);
      
      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('payload');
      expect(result?.user).toMatchObject({
        id: mockUser.id,
        primaryEmail: 'test@example.com',
        firstName: mockUser.firstName,
        lastName: mockUser.lastName,
        hasPassword: true,
        emails: mockUser.emails,
        passwords: mockUser.passwords,
        passkeys: mockUser.passkeys
      });
      expect(result?.payload).toEqual(mockPayload);
    });

    it('should return 401 for missing token', async () => {
      const request = new NextRequest('http://localhost:3000/api/test');

      const result = await authMiddleware(request);
      
      expect(result).toBeInstanceOf(Response);
      expect(result?.status).toBe(401);
    });

    it('should return 401 for invalid token format', async () => {
      const request = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'authorization': 'InvalidFormat token'
        }
      });

      const result = await authMiddleware(request);
      
      expect(result).toBeInstanceOf(Response);
      expect(result?.status).toBe(401);
    });

    it('should return 401 for invalid token', async () => {
      const mockVerifyAccessToken = verifyAccessToken as jest.MockedFunction<typeof verifyAccessToken>;
      mockVerifyAccessToken.mockReturnValue(null);

      const request = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'authorization': 'Bearer invalid-token'
        }
      });

      const result = await authMiddleware(request);
      
      expect(result).toBeInstanceOf(Response);
      expect(result?.status).toBe(401);
    });

    it('should return 401 for non-existent user', async () => {
      const mockVerifyAccessToken = verifyAccessToken as jest.MockedFunction<typeof verifyAccessToken>;
      const mockPrisma = prisma as jest.Mocked<typeof prisma>;
      
      mockVerifyAccessToken.mockReturnValue(mockPayload);
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const request = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'authorization': 'Bearer valid-token'
        }
      });

      const result = await authMiddleware(request);
      
      expect(result).toBeInstanceOf(Response);
      expect(result?.status).toBe(401);
    });

    it('should handle database errors gracefully', async () => {
      const mockVerifyAccessToken = verifyAccessToken as jest.MockedFunction<typeof verifyAccessToken>;
      const mockPrisma = prisma as jest.Mocked<typeof prisma>;
      
      mockVerifyAccessToken.mockReturnValue(mockPayload);
      mockPrisma.user.findUnique.mockRejectedValue(new Error('Database error'));

      const request = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'authorization': 'Bearer valid-token'
        }
      });

      const result = await authMiddleware(request);
      
      expect(result).toBeInstanceOf(Response);
      expect(result?.status).toBe(500);
    });

    it('should include user relations in query', async () => {
      const mockVerifyAccessToken = verifyAccessToken as jest.MockedFunction<typeof verifyAccessToken>;
      const mockPrisma = prisma as jest.Mocked<typeof prisma>;
      
      mockVerifyAccessToken.mockReturnValue(mockPayload);
      mockPrisma.user.findUnique.mockResolvedValue(mockUser as any);

      const request = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'authorization': 'Bearer valid-token'
        }
      });

      await authenticateToken(request);
      
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: mockPayload.userId },
        include: {
          emails: true,
          passwords: true,
          passkeys: true,
        }
      });
    });
  });

  describe('createAuthResponse', () => {
    it('should create proper auth response structure', () => {
      const result = createAuthResponse(mockUser, mockPayload);
      
      expect(result).toHaveProperty('user');
      expect(result).toHaveProperty('token');
      
      expect(result.user).toMatchObject({
        id: mockUser.id,
        primaryEmail: mockUser.primaryEmail,
        firstName: mockUser.firstName,
        lastName: mockUser.lastName,
        hasPassword: true
      });
      
      expect(result.user.emails).toHaveLength(1);
      expect(result.user.emails[0]).toMatchObject({
        id: mockUser.emails[0].id,
        email: mockUser.emails[0].email,
        isVerified: mockUser.emails[0].isVerified,
        isPrimary: mockUser.emails[0].isPrimary
      });
      
      expect(result.user.passkeys).toHaveLength(1);
      expect(result.user.passkeys[0]).toMatchObject({
        id: mockUser.passkeys[0].id,
        name: mockUser.passkeys[0].name,
        createdAt: mockUser.passkeys[0].createdAt,
        lastUsed: mockUser.passkeys[0].lastUsed
      });
    });

    it('should handle user without password', () => {
      const userWithoutPassword = { ...mockUser, passwords: null };
      const result = createAuthResponse(userWithoutPassword, mockPayload);
      
      expect(result.user.hasPassword).toBe(false);
    });

    it('should handle user without emails', () => {
      const userWithoutEmails = { ...mockUser, emails: [] };
      const result = createAuthResponse(userWithoutEmails, mockPayload);
      
      expect(result.user.emails).toHaveLength(0);
    });

    it('should handle user without passkeys', () => {
      const userWithoutPasskeys = { ...mockUser, passkeys: [] };
      const result = createAuthResponse(userWithoutPasskeys, mockPayload);
      
      expect(result.user.passkeys).toHaveLength(0);
    });

    it('should preserve token payload', () => {
      const result = createAuthResponse(mockUser, mockPayload);
      
      expect(result.token).toEqual(mockPayload);
    });
  });

  describe('Edge Cases', () => {
    it('should handle malformed authorization header', async () => {
      const request = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'authorization': 'Bearer'
        }
      });

      const result = await authMiddleware(request);
      
      expect(result).toBeInstanceOf(Response);
      expect(result?.status).toBe(401);
    });

    it('should handle empty authorization header', async () => {
      const request = new NextRequest('http://localhost:3000/api/test', {
        headers: {
          'authorization': ''
        }
      });

      const result = await authMiddleware(request);
      
      expect(result).toBeInstanceOf(Response);
      expect(result?.status).toBe(401);
    });

    it('should handle null authorization header', async () => {
      const request = new NextRequest('http://localhost:3000/api/test', {
        headers: {}
      });

      const result = await authMiddleware(request);
      
      expect(result).toBeInstanceOf(Response);
      expect(result?.status).toBe(401);
    });
  });
});
