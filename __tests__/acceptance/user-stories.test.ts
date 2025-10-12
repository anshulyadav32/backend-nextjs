import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { NextRequest, NextResponse } from 'next/server';
import { POST as loginHandler } from '@/app/api/auth/login/password/route';
import { POST as registerHandler } from '@/app/api/auth/register/route';
import { POST as forgotPasswordHandler } from '@/app/api/auth/forgot-password/route';
import { POST as resetPasswordHandler } from '@/app/api/auth/reset-password/route';
import { GET as meHandler } from '@/app/api/auth/me/route';
import { POST as logoutHandler } from '@/app/api/auth/logout/route';
import { authenticateToken } from '@/middleware/auth';
import { sendPasswordResetEmail } from '@/lib/email';
import { verifyRefreshToken } from '@/lib/jwt';

// Mock dependencies
jest.mock('@/lib/db', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    email: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    password: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      upsert: jest.fn(),
    },
    refreshToken: {
      create: jest.fn(),
      findUnique: jest.fn(),
      delete: jest.fn(),
      deleteMany: jest.fn(),
    },
    auditLog: {
      create: jest.fn(),
    },
    passwordReset: {
      create: jest.fn(),
      findUnique: jest.fn(),
      deleteMany: jest.fn(),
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
  verifyAccessToken: jest.fn(),
  verifyRefreshToken: jest.fn(),
}));

jest.mock('@/lib/email', () => ({
  sendEmail: jest.fn(),
  sendVerificationEmail: jest.fn(),
  sendPasswordResetEmail: jest.fn(),
}));

jest.mock('@/middleware/rateLimit', () => ({
  rateLimit: jest.fn(),
}));

jest.mock('@/middleware/auth', () => ({
  authenticateToken: jest.fn(),
  createAuthResponse: jest.fn(),
  authMiddleware: jest.fn(),
}));

import { prisma } from '@/lib/db';
import { hashPassword, verifyPassword, validatePasswordStrength } from '@/lib/password';
import { generateAccessToken, generateRefreshToken, verifyAccessToken } from '@/lib/jwt';
import { sendEmail } from '@/lib/email';
import { rateLimit } from '@/middleware/rateLimit';

describe('User Story Acceptance Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Default mock implementations
    (rateLimit as jest.Mock).mockReturnValue({ success: true });
    (validatePasswordStrength as jest.Mock).mockReturnValue({ isValid: true, score: 4, feedback: [] });
    (hashPassword as jest.Mock).mockResolvedValue('hashed-password');
    (verifyPassword as jest.Mock).mockResolvedValue(true);
    (generateAccessToken as jest.Mock).mockReturnValue('access-token');
    (generateRefreshToken as jest.Mock).mockReturnValue('refresh-token');
    (sendEmail as jest.Mock).mockResolvedValue({ success: true, messageId: 'msg123' });
  });

  describe('User Registration Story', () => {
    it('should allow new user to register with valid information', async () => {
      // Given: A new user wants to create an account
      const userData = {
        email: 'newuser@example.com',
        password: 'SecurePassword123',
        firstName: 'John',
        lastName: 'Doe'
      };

      // Mock: User doesn't exist yet
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.user.create as jest.Mock).mockResolvedValue({
        id: 'user123',
        ...userData,
        role: 'user',
        isEmailVerified: false,
        is2FAEnabled: false,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      (prisma.email.create as jest.Mock).mockResolvedValue({
        id: 'email123',
        email: userData.email,
        isPrimary: true,
        isVerified: false,
        userId: 'user123'
      });
      (prisma.password.create as jest.Mock).mockResolvedValue({
        id: 'password123',
        hash: 'hashed-password',
        userId: 'user123'
      });
      (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
        const tx = {
          user: { create: prisma.user.create },
          email: { create: prisma.email.create },
          password: { 
            create: prisma.password.create,
            upsert: prisma.password.upsert
          },
          passwordReset: {
            deleteMany: prisma.passwordReset.deleteMany
          }
        };
        return await callback(tx);
      });

      // When: User submits registration form
      const request = new NextRequest('http://localhost:3000/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(userData),
        headers: {
          'content-type': 'application/json'
        }
      });

      const response = await registerHandler(request);
      const data = await response.json();

      // Then: User account is created successfully
      expect(response.status).toBe(200);
      expect(data.message).toBe('Registration successful. Please check your email to verify your account.');
      expect(data.userId).toBe('user123');
    });

    it('should prevent duplicate email registration', async () => {
      // Given: A user with email already exists
      (prisma.email.findUnique as jest.Mock).mockResolvedValue({
        id: 'existing-email',
        email: 'existing@example.com',
        isPrimary: true,
        isVerified: false
      });

      // When: Another user tries to register with same email
      const request = new NextRequest('http://localhost:3000/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email: 'existing@example.com',
          password: 'SecurePassword123',
          firstName: 'Jane',
          lastName: 'Smith'
        }),
        headers: {
          'content-type': 'application/json'
        }
      });

      const response = await registerHandler(request);
      const data = await response.json();

      // Then: Registration is rejected
      expect(response.status).toBe(400);
      expect(data.error).toBe('Email already registered');
    });
  });

  describe('User Login Story', () => {
    it('should allow registered user to login with correct credentials', async () => {
      // Given: A registered user with verified email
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

      (prisma.password.findUnique as jest.Mock).mockResolvedValue({
        id: 'password123',
        hash: 'hashed-password',
        userId: 'user123'
      });

      // When: User provides correct credentials
      const request = new NextRequest('http://localhost:3000/api/auth/login/password', {
        method: 'POST',
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'SecurePassword123'
        }),
        headers: {
          'content-type': 'application/json'
        }
      });

      const response = await loginHandler(request);
      const data = await response.json();

      // Then: User is authenticated successfully
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.user.primaryEmail).toBe('test@example.com');
      expect(data.accessToken).toBe('access-token');
      expect(data.refreshToken).toBe('refresh-token');
    });

    it('should reject login with incorrect credentials', async () => {
      // Given: A registered user
      (prisma.email.findUnique as jest.Mock).mockResolvedValue(null);

      // When: User provides incorrect credentials
      const request = new NextRequest('http://localhost:3000/api/auth/login/password', {
        method: 'POST',
        body: JSON.stringify({
          email: 'nonexistent@example.com',
          password: 'WrongPassword'
        }),
        headers: {
          'content-type': 'application/json'
        }
      });

      const response = await loginHandler(request);
      const data = await response.json();

      // Then: Login is rejected
      expect(response.status).toBe(401);
      expect(data.error).toBe('Invalid credentials');
    });

    it('should require email verification before login', async () => {
      // Given: A registered user with unverified email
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

      // When: User tries to login
      const request = new NextRequest('http://localhost:3000/api/auth/login/password', {
        method: 'POST',
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'SecurePassword123'
        }),
        headers: {
          'content-type': 'application/json'
        }
      });

      const response = await loginHandler(request);
      const data = await response.json();

      // Then: Login is rejected until email is verified
      expect(response.status).toBe(401);
      expect(data.error).toBe('Please verify your email before logging in');
    });
  });

  describe('Password Reset Story', () => {
    it('should allow user to request password reset', async () => {
      // Given: A registered user
      const mockUser = {
        id: 'user123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe'
      };

      (prisma.email.findUnique as jest.Mock).mockResolvedValue({
        id: 'email123',
        email: 'test@example.com',
        isPrimary: true,
        isVerified: true,
        userId: 'user123'
      });

      // Mock sendPasswordResetEmail to return true
      (sendPasswordResetEmail as jest.Mock).mockResolvedValue(true);

      // When: User requests password reset
      const request = new NextRequest('http://localhost:3000/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({
          email: 'test@example.com'
        }),
        headers: {
          'content-type': 'application/json'
        }
      });

      const response = await forgotPasswordHandler(request);
      const data = await response.json();

      // Then: Password reset email is sent
      expect(response.status).toBe(200);
      expect(data.message).toBe('If the email exists, a password reset link has been sent.');
      expect(sendPasswordResetEmail).toHaveBeenCalledWith(
        'test@example.com',
        expect.any(String) // reset token
      );
    });

    it('should allow user to reset password with valid token', async () => {
      // Given: A user with valid reset token
      const mockUser = {
        id: 'user123',
        email: 'test@example.com',
        firstName: 'John',
        lastName: 'Doe'
      };

      (prisma.passwordReset.findUnique as jest.Mock).mockResolvedValue({
        id: 'reset123',
        resetToken: 'valid-reset-token',
        expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour from now
        email: {
          id: 'email123',
          email: 'test@example.com',
          user: mockUser
        }
      });
      (prisma.password.update as jest.Mock).mockResolvedValue({
        id: 'password123',
        hash: 'new-hashed-password',
        userId: 'user123'
      });

      // When: User submits new password with valid token
      const request = new NextRequest('http://localhost:3000/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          token: 'valid-reset-token',
          password: 'NewSecurePassword123'
        }),
        headers: {
          'content-type': 'application/json'
        }
      });

      const response = await resetPasswordHandler(request);
      const data = await response.json();

      // Then: Password is updated successfully
      expect(response.status).toBe(200);
      expect(data.message).toBe('Password reset successfully');
    });
  });

  describe('User Profile Story', () => {
    it('should allow authenticated user to view their profile', async () => {
      // Given: An authenticated user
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

      // Mock authenticateToken to return user
      (authenticateToken as jest.Mock).mockResolvedValue({
        success: true,
        user: mockUser
      });

      // Mock createAuthResponse to return serializable response
      const { createAuthResponse } = require('@/middleware/auth');
      (createAuthResponse as jest.Mock).mockReturnValue({
        success: true,
        user: {
          id: mockUser.id,
          primaryEmail: mockUser.email,
          firstName: mockUser.firstName,
          lastName: mockUser.lastName,
          hasPassword: true,
          emails: [],
          passwords: [],
          passkeys: []
        },
        token: { userId: mockUser.id, email: mockUser.email, role: mockUser.role },
        payload: { userId: mockUser.id, email: mockUser.email, role: mockUser.role }
      });

      // Mock prisma.user.findUnique
      jest.doMock('@/lib/db', () => ({
        prisma: {
          user: {
            findUnique: jest.fn().mockResolvedValue(mockUser)
          }
        }
      }));

      // When: User requests their profile
      const request = new NextRequest('http://localhost:3000/api/auth/me', {
        headers: {
          'authorization': 'Bearer valid-token'
        }
      });

      const response = await meHandler(request);
      const data = await response.json();

      // Then: User profile is returned
      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.user.id).toBe('user123');
      expect(data.user.primaryEmail).toBe('test@example.com');
      expect(data.user.firstName).toBe('John');
      expect(data.user.lastName).toBe('Doe');
    });

    it('should reject unauthenticated profile requests', async () => {
      // Given: No authentication token
      const request = new NextRequest('http://localhost:3000/api/auth/me');

      // Mock authenticateToken to return NextResponse for unauthenticated requests
      (authenticateToken as jest.Mock).mockResolvedValue(
        NextResponse.json(
          { error: 'No token provided' },
          { status: 401 }
        )
      );

      const response = await meHandler(request);
      const data = await response.json();

      // Then: Request is rejected
      expect(response.status).toBe(401);
      expect(data.error).toBe('No token provided');
    });
  });

  describe('User Logout Story', () => {
    it('should allow authenticated user to logout', async () => {
      // Given: An authenticated user
      (verifyRefreshToken as jest.Mock).mockReturnValue({
        userId: 'user123',
        email: 'test@example.com',
        role: 'user'
      });

      (prisma.refreshToken.deleteMany as jest.Mock).mockResolvedValue({ count: 1 });

      // When: User requests logout
      const request = new NextRequest('http://localhost:3000/api/auth/logout', {
        method: 'POST',
        body: JSON.stringify({
          refreshToken: 'valid-refresh-token'
        }),
        headers: {
          'content-type': 'application/json'
        }
      });

      const response = await logoutHandler(request);
      const data = await response.json();

      // Then: User is logged out successfully
      expect(response.status).toBe(200);
      expect(data.message).toBe('Logged out successfully');
    });
  });

  describe('Security Story', () => {
    it('should prevent brute force attacks with rate limiting', async () => {
      // Given: Rate limiting is enabled
      (rateLimit as jest.Mock).mockReturnValue({
        success: false,
        error: 'Rate limit exceeded'
      });

      // When: Multiple failed login attempts are made
      const request = new NextRequest('http://localhost:3000/api/auth/login/password', {
        method: 'POST',
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'wrongpassword'
        }),
        headers: {
          'content-type': 'application/json'
        }
      });

      const response = await loginHandler(request);
      const data = await response.json();

      // Then: Requests are rate limited
      expect(response.status).toBe(429);
      expect(data.error).toBe('Rate limit exceeded');
    });

    it('should validate password strength requirements', async () => {
      // Given: Password strength validation is enabled
      (validatePasswordStrength as jest.Mock).mockReturnValue({
        isValid: false,
        score: 1,
        feedback: ['Password must contain at least one uppercase letter', 'Password must contain at least one number']
      });

      // When: User tries to register with weak password
      const request = new NextRequest('http://localhost:3000/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email: 'test@example.com',
          password: 'weak',
          firstName: 'John',
          lastName: 'Doe'
        }),
        headers: {
          'content-type': 'application/json'
        }
      });

      const response = await registerHandler(request);
      const data = await response.json();

      // Then: Registration is rejected
      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid input data');
    });
  });

  describe('User Experience Story', () => {
    it('should provide clear error messages for invalid input', async () => {
      // Given: Invalid input data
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

      // Then: Clear error message is provided
      expect(response.status).toBe(400);
      expect(data.error).toBe('Invalid input data');
    });

    it('should handle server errors gracefully', async () => {
      // Given: Server error occurs
      (prisma.email.findUnique as jest.Mock).mockRejectedValue(new Error('Database connection failed'));

      // When: User makes a request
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

      // Then: Graceful error response is returned
      expect(response.status).toBe(500);
      expect(data.error).toBe('Internal server error');
    });
  });
});
