import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { NextRequest } from 'next/server';
import { POST as loginHandler } from '@/app/api/auth/login/password/route';
import { POST as registerHandler } from '@/app/api/auth/register/route';

// Mock dependencies
jest.mock('@/lib/db', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    email: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    password: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    refreshToken: {
      create: jest.fn(),
    },
    auditLog: {
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  }
}));

jest.mock('@/lib/password', () => ({
  hashPassword: jest.fn(),
  verifyPassword: jest.fn(),
  validatePasswordStrength: jest.fn(),
}));

jest.mock('@/lib/jwt', () => ({
  generateAccessToken: jest.fn(),
  generateRefreshToken: jest.fn(),
}));

jest.mock('@/middleware/rateLimit', () => ({
  rateLimit: jest.fn(),
}));

import { prisma } from '@/lib/db';
import { hashPassword, verifyPassword, validatePasswordStrength } from '@/lib/password';
import { generateAccessToken, generateRefreshToken } from '@/lib/jwt';
import { rateLimit } from '@/middleware/rateLimit';

describe('Auth API Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Default mock implementations
    (rateLimit as jest.Mock).mockReturnValue({ success: true });
    (verifyPassword as jest.Mock).mockResolvedValue(true);
    (hashPassword as jest.Mock).mockResolvedValue('hashed-password');
    (generateAccessToken as jest.Mock).mockReturnValue('access-token');
    (generateRefreshToken as jest.Mock).mockReturnValue('refresh-token');
    (validatePasswordStrength as jest.Mock).mockReturnValue({ isValid: true, message: 'Password is valid' });
    
    // Default database mocks
    (prisma.password.findUnique as jest.Mock).mockResolvedValue({
      id: 'password123',
      hash: 'hashed-password',
      userId: 'user123'
    });
    (prisma.refreshToken.create as jest.Mock).mockResolvedValue({
      id: 'refresh123',
      token: 'refresh-token',
      userId: 'user123'
    });
    (prisma.auditLog.create as jest.Mock).mockResolvedValue({
      id: 'audit123',
      userId: 'user123',
      action: 'LOGIN'
    });
    (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
      const tx = {
        user: { 
          create: jest.fn().mockResolvedValue({
            id: 'user123',
            primaryEmail: 'test@example.com',
            firstName: 'John',
            lastName: 'Doe'
          })
        },
        email: { 
          create: jest.fn().mockResolvedValue({
            id: 'email123',
            email: 'test@example.com',
            isPrimary: true,
            verificationToken: 'token123'
          })
        },
        password: { 
          create: jest.fn().mockResolvedValue({
            id: 'password123',
            hash: 'hashed-password',
            userId: 'user123'
          })
        }
      };
      return await callback(tx);
    });
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  describe('POST /api/auth/login/password', () => {
    it('should login user with valid credentials', async () => {
      const mockUser = {
        id: 'user123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
        isEmailVerified: true,
        is2FAEnabled: false,
        createdAt: new Date(),
        updatedAt: new Date()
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

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.user).toBeDefined();
      expect(data.accessToken).toBe('access-token');
      expect(data.refreshToken).toBe('refresh-token');
    });

    it('should reject login with invalid credentials', async () => {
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

      expect(response.status).toBe(401);
      expect(data.error).toBe('Invalid credentials');
    });

    it('should reject login with unverified email', async () => {
      const mockUser = {
        id: 'user123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
        isEmailVerified: false,
        is2FAEnabled: false,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const mockEmail = {
        id: 'email123',
        email: 'test@example.com',
        isPrimary: true,
        isVerified: false,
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

      expect(response.status).toBe(401);
      expect(data.error).toBe('Please verify your email before logging in');
    });

    it('should handle rate limiting', async () => {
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

      expect(response.status).toBe(429);
      expect(data.error).toBe('Rate limit exceeded');
    });

    it('should handle invalid input', async () => {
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

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid input data');
    });
  });

  describe('POST /api/auth/register', () => {
    it('should register new user successfully', async () => {
      const mockUser = {
        id: 'user123',
        email: 'newuser@example.com',
        firstName: 'Jane',
        lastName: 'Smith',
        role: 'user',
        isEmailVerified: false,
        is2FAEnabled: false,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.user.create as jest.Mock).mockResolvedValue(mockUser);
      (prisma.email.create as jest.Mock).mockResolvedValue({
        id: 'email123',
        email: 'newuser@example.com',
        isPrimary: true,
        isVerified: false,
        userId: 'user123'
      });
      (prisma.password.create as jest.Mock).mockResolvedValue({
        id: 'password123',
        hash: 'hashed-password',
        userId: 'user123'
      });

      const request = new NextRequest('http://localhost:3000/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email: 'newuser@example.com',
          password: 'password123',
          firstName: 'Jane',
          lastName: 'Smith'
        }),
        headers: {
          'content-type': 'application/json'
        }
      });

      const response = await registerHandler(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.message).toBe('Registration successful. Please check your email to verify your account.');
      expect(data.userId).toBe('user123');
    });

    it('should reject registration with existing email', async () => {
      (prisma.email.findUnique as jest.Mock).mockResolvedValue({
        id: 'existing-email',
        email: 'existing@example.com',
        isPrimary: true,
        isVerified: false
      });

      const request = new NextRequest('http://localhost:3000/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email: 'existing@example.com',
          password: 'password123',
          firstName: 'John',
          lastName: 'Doe'
        }),
        headers: {
          'content-type': 'application/json'
        }
      });

      const response = await registerHandler(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Email already registered');
    });

    it('should validate password strength', async () => {
      const request = new NextRequest('http://localhost:3000/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email: 'test@example.com',
          password: '123', // Weak password
          firstName: 'John',
          lastName: 'Doe'
        }),
        headers: {
          'content-type': 'application/json'
        }
      });

      const response = await registerHandler(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid input data');
    });
  });
});
