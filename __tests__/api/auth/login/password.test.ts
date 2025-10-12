import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { NextRequest } from 'next/server';
import { POST } from '@/app/api/auth/login/password/route';
import { prisma } from '@/lib/db';
import { verifyPassword } from '@/lib/password';
import { generateAccessToken, generateRefreshToken } from '@/lib/jwt';
import { rateLimit } from '@/middleware/rateLimit';

// Mock dependencies
jest.mock('@/lib/db');
jest.mock('@/lib/password');
jest.mock('@/lib/jwt');
jest.mock('@/middleware/rateLimit');

describe('POST /api/auth/login/password', () => {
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
    ]
  };

  const mockEmailRecord = {
    id: 'email-1',
    email: 'test@example.com',
    isVerified: true,
    isPrimary: true,
    user: {
      id: 'test-user-id',
      primaryEmail: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
      passwords: {
        id: 'password-1',
        passwordHash: 'hashed-password'
      },
      emails: [
        {
          id: 'email-1',
          email: 'test@example.com',
          isVerified: true,
          isPrimary: true
        }
      ]
    }
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Successful Login', () => {
    it('should login with valid credentials', async () => {
      const mockPrisma = prisma as jest.Mocked<typeof prisma>;
      const mockVerifyPassword = verifyPassword as jest.MockedFunction<typeof verifyPassword>;
      const mockGenerateAccessToken = generateAccessToken as jest.MockedFunction<typeof generateAccessToken>;
      const mockGenerateRefreshToken = generateRefreshToken as jest.MockedFunction<typeof generateRefreshToken>;
      const mockRateLimit = rateLimit as jest.MockedFunction<typeof rateLimit>;

      // Setup mocks
      mockRateLimit.mockReturnValue({ success: true });
      mockPrisma.email.findUnique.mockResolvedValue(mockEmailRecord as any);
      mockPrisma.password.findUnique.mockResolvedValue({
        id: 'password-1',
        userId: 'test-user-id',
        hash: 'hashed-password'
      } as any);
      mockVerifyPassword.mockResolvedValue(true);
      mockGenerateAccessToken.mockReturnValue('access-token');
      mockGenerateRefreshToken.mockReturnValue('refresh-token');
      mockPrisma.refreshToken.create.mockResolvedValue({} as any);

      const request = new NextRequest('http://localhost:3000/api/auth/login/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '127.0.0.1'
        },
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'password123'
        })
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveProperty('accessToken');
      expect(data).toHaveProperty('refreshToken');
      expect(data).toHaveProperty('user');
      expect(data.user).toMatchObject({
        id: mockUser.id,
        primaryEmail: mockUser.primaryEmail,
        firstName: mockUser.firstName,
        lastName: mockUser.lastName
      });
    });

    it('should store refresh token in database', async () => {
      const mockPrisma = prisma as jest.Mocked<typeof prisma>;
      const mockVerifyPassword = verifyPassword as jest.MockedFunction<typeof verifyPassword>;
      const mockGenerateAccessToken = generateAccessToken as jest.MockedFunction<typeof generateAccessToken>;
      const mockGenerateRefreshToken = generateRefreshToken as jest.MockedFunction<typeof generateRefreshToken>;
      const mockRateLimit = rateLimit as jest.MockedFunction<typeof rateLimit>;

      mockRateLimit.mockReturnValue({ success: true });
      mockPrisma.email.findUnique.mockResolvedValue(mockEmailRecord as any);
      mockVerifyPassword.mockResolvedValue(true);
      mockGenerateAccessToken.mockReturnValue('access-token');
      mockGenerateRefreshToken.mockReturnValue('refresh-token');
      mockPrisma.refreshToken.create.mockResolvedValue({} as any);

      const request = new NextRequest('http://localhost:3000/api/auth/login/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '127.0.0.1'
        },
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'password123'
        })
      });

      await POST(request);

      expect(mockPrisma.refreshToken.create).toHaveBeenCalledWith({
        data: {
          userId: mockEmailRecord.user.id,
          token: 'refresh-token',
          expiresAt: expect.any(Date)
        }
      });
    });
  });

  describe('Rate Limiting', () => {
    it('should return rate limit error when exceeded', async () => {
      const mockRateLimit = rateLimit as jest.MockedFunction<typeof rateLimit>;
      mockRateLimit.mockReturnValue({ 
        success: false, 
        error: 'Too many requests', 
        resetTime: Date.now() + 60000 
      });

      const request = new NextRequest('http://localhost:3000/api/auth/login/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '127.0.0.1'
        },
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'password123'
        })
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(429);
      expect(data.error).toBe('Too many requests');
    });
  });

  describe('Invalid Credentials', () => {
    it('should return 401 for non-existent email', async () => {
      const mockPrisma = prisma as jest.Mocked<typeof prisma>;
      const mockRateLimit = rateLimit as jest.MockedFunction<typeof rateLimit>;

      mockRateLimit.mockReturnValue({ success: true });
      mockPrisma.email.findUnique.mockResolvedValue(null);

      const request = new NextRequest('http://localhost:3000/api/auth/login/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '127.0.0.1'
        },
        body: JSON.stringify({
          email: 'nonexistent@example.com',
          password: 'password123'
        })
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe('Invalid credentials');
    });

    it('should return 401 for user without password', async () => {
      const mockPrisma = prisma as jest.Mocked<typeof prisma>;
      const mockRateLimit = rateLimit as jest.MockedFunction<typeof rateLimit>;

      mockRateLimit.mockReturnValue({ success: true });
      mockPrisma.email.findUnique.mockResolvedValue(mockEmailRecord as any);
      mockPrisma.password.findUnique.mockResolvedValue(null);

      const request = new NextRequest('http://localhost:3000/api/auth/login/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '127.0.0.1'
        },
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'password123'
        })
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe('Invalid credentials');
    });

    it('should return 401 for wrong password', async () => {
      const mockPrisma = prisma as jest.Mocked<typeof prisma>;
      const mockVerifyPassword = verifyPassword as jest.MockedFunction<typeof verifyPassword>;
      const mockRateLimit = rateLimit as jest.MockedFunction<typeof rateLimit>;

      mockRateLimit.mockReturnValue({ success: true });
      mockPrisma.email.findUnique.mockResolvedValue(mockEmailRecord as any);
      mockVerifyPassword.mockResolvedValue(false);

      const request = new NextRequest('http://localhost:3000/api/auth/login/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '127.0.0.1'
        },
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'wrongpassword'
        })
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe('Invalid credentials');
    });

    it('should return 401 for unverified email', async () => {
      const mockPrisma = prisma as jest.Mocked<typeof prisma>;
      const mockVerifyPassword = verifyPassword as jest.MockedFunction<typeof verifyPassword>;
      const mockRateLimit = rateLimit as jest.MockedFunction<typeof rateLimit>;

      mockRateLimit.mockReturnValue({ success: true });
      mockPrisma.email.findUnique.mockResolvedValue({
        ...mockEmailRecord,
        isVerified: false
      } as any);
      mockPrisma.password.findUnique.mockResolvedValue({
        id: 'password-1',
        userId: 'test-user-id',
        hash: 'hashed-password'
      } as any);
      mockVerifyPassword.mockResolvedValue(true);

      const request = new NextRequest('http://localhost:3000/api/auth/login/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '127.0.0.1'
        },
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'password123'
        })
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toBe('Please verify your email before logging in');
    });
  });

  describe('Input Validation', () => {
    it('should return 400 for invalid input data', async () => {
      const mockRateLimit = rateLimit as jest.MockedFunction<typeof rateLimit>;
      mockRateLimit.mockReturnValue({ success: true });

      const request = new NextRequest('http://localhost:3000/api/auth/login/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '127.0.0.1'
        },
        body: JSON.stringify({
          email: 'invalid-email',
          password: '123'
        })
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid input data');
      expect(data.details).toBeDefined();
    });

    it('should return 400 for missing required fields', async () => {
      const mockRateLimit = rateLimit as jest.MockedFunction<typeof rateLimit>;
      mockRateLimit.mockReturnValue({ success: true });

      const request = new NextRequest('http://localhost:3000/api/auth/login/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '127.0.0.1'
        },
        body: JSON.stringify({
          email: 'test@example.com'
          // Missing password
        })
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid input data');
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      const mockPrisma = prisma as jest.Mocked<typeof prisma>;
      const mockRateLimit = rateLimit as jest.MockedFunction<typeof rateLimit>;

      mockRateLimit.mockReturnValue({ success: true });
      mockPrisma.email.findUnique.mockRejectedValue(new Error('Database connection failed'));

      const request = new NextRequest('http://localhost:3000/api/auth/login/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '127.0.0.1'
        },
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'password123'
        })
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe('Internal server error');
    });

    it('should handle malformed JSON', async () => {
      const mockRateLimit = rateLimit as jest.MockedFunction<typeof rateLimit>;
      mockRateLimit.mockReturnValue({ success: true });

      const request = new NextRequest('http://localhost:3000/api/auth/login/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '127.0.0.1'
        },
        body: 'invalid json'
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data.error).toBe('Internal server error');
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty request body', async () => {
      const mockRateLimit = rateLimit as jest.MockedFunction<typeof rateLimit>;
      mockRateLimit.mockReturnValue({ success: true });

      const request = new NextRequest('http://localhost:3000/api/auth/login/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '127.0.0.1'
        },
        body: JSON.stringify({})
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid input data');
    });

    it('should handle null request body', async () => {
      const mockRateLimit = rateLimit as jest.MockedFunction<typeof rateLimit>;
      mockRateLimit.mockReturnValue({ success: true });

      const request = new NextRequest('http://localhost:3000/api/auth/login/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '127.0.0.1'
        },
        body: JSON.stringify(null)
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid input data');
    });
  });
});
