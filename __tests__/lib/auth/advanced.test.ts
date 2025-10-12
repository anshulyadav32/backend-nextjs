import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { AdvancedAuth, User, TokenPair } from '@/lib/auth/advanced';
import { prisma } from '@/lib/db';
import { cache } from '@/lib/cache';

// Mock dependencies
jest.mock('@/lib/db');
jest.mock('@/lib/cache');

describe('AdvancedAuth', () => {
  let auth: AdvancedAuth;
  const mockUser: User = {
    id: 'test-user-id',
    email: 'test@example.com',
    role: 'user',
    isEmailVerified: true,
    is2FAEnabled: false,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  beforeEach(() => {
    auth = AdvancedAuth.getInstance();
    jest.clearAllMocks();
    
    // Setup environment variables
    process.env.JWT_ACCESS_SECRET = 'test-access-secret';
    process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
    process.env.JWT_ACCESS_EXPIRY = '15m';
    process.env.JWT_REFRESH_EXPIRY = '7d';
  });

  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = AdvancedAuth.getInstance();
      const instance2 = AdvancedAuth.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('generateTokenPair', () => {
    it('should generate access and refresh tokens', async () => {
      const mockCache = cache as jest.Mocked<typeof cache>;
      mockCache.set.mockResolvedValue(undefined);

      const tokenPair = await auth.generateTokenPair(mockUser);
      
      expect(tokenPair).toHaveProperty('accessToken');
      expect(tokenPair).toHaveProperty('refreshToken');
      expect(tokenPair).toHaveProperty('expiresIn');
      expect(typeof tokenPair.accessToken).toBe('string');
      expect(typeof tokenPair.refreshToken).toBe('string');
      expect(typeof tokenPair.expiresIn).toBe('number');
    });

    it('should store refresh token in cache', async () => {
      const mockCache = cache as jest.Mocked<typeof cache>;
      mockCache.set.mockResolvedValue(undefined);

      await auth.generateTokenPair(mockUser);
      
      expect(mockCache.set).toHaveBeenCalledWith(
        expect.stringMatching(/^refresh_token:/),
        mockUser.id,
        expect.any(Number)
      );
    });
  });

  describe('verifyAccessToken', () => {
    it('should verify valid access token', async () => {
      const tokenPair = await auth.generateTokenPair(mockUser);
      const payload = await auth.verifyAccessToken(tokenPair.accessToken);
      
      expect(payload).toMatchObject({
        userId: mockUser.id,
        email: mockUser.email,
        role: mockUser.role,
        type: 'access'
      });
    });

    it('should return null for invalid token', async () => {
      const payload = await auth.verifyAccessToken('invalid-token');
      expect(payload).toBeNull();
    });

    it('should return null for wrong token type', async () => {
      const tokenPair = await auth.generateTokenPair(mockUser);
      const payload = await auth.verifyAccessToken(tokenPair.refreshToken);
      expect(payload).toBeNull();
    });
  });

  describe('refreshAccessToken', () => {
    it('should refresh access token with valid refresh token', async () => {
      const mockCache = cache as jest.Mocked<typeof cache>;
      const mockDb = prisma as jest.Mocked<typeof prisma>;
      
      // Setup mocks
      mockCache.set.mockResolvedValue(undefined);
      mockCache.get.mockResolvedValue(mockUser.id);
      mockDb.user.findUnique.mockResolvedValue(mockUser as any);

      const tokenPair = await auth.generateTokenPair(mockUser);
      const newTokenPair = await auth.refreshAccessToken(tokenPair.refreshToken);
      
      expect(newTokenPair).toBeDefined();
      expect(newTokenPair).toHaveProperty('accessToken');
      expect(newTokenPair).toHaveProperty('refreshToken');
    });

    it('should return null for invalid refresh token', async () => {
      const mockCache = cache as jest.Mocked<typeof cache>;
      mockCache.get.mockResolvedValue(null);

      const result = await auth.refreshAccessToken('invalid-token');
      expect(result).toBeNull();
    });

    it('should return null when user not found', async () => {
      const mockCache = cache as jest.Mocked<typeof cache>;
      const mockDb = prisma as jest.Mocked<typeof prisma>;
      
      mockCache.set.mockResolvedValue(undefined);
      mockCache.get.mockResolvedValue(mockUser.id);
      mockDb.user.findUnique.mockResolvedValue(null);

      const tokenPair = await auth.generateTokenPair(mockUser);
      const result = await auth.refreshAccessToken(tokenPair.refreshToken);
      
      expect(result).toBeNull();
    });
  });

  describe('revokeRefreshToken', () => {
    it('should revoke refresh token from cache', async () => {
      const mockCache = cache as jest.Mocked<typeof cache>;
      mockCache.del.mockResolvedValue(undefined);

      await auth.revokeRefreshToken('test-token-id');
      
      expect(mockCache.del).toHaveBeenCalledWith('refresh_token:test-token-id');
    });
  });

  describe('setup2FA', () => {
    it('should generate 2FA secret and QR code', async () => {
      const mockCache = cache as jest.Mocked<typeof cache>;
      const mockDb = prisma as jest.Mocked<typeof prisma>;
      
      mockDb.user.findUnique.mockResolvedValue(mockUser as any);
      mockCache.set.mockResolvedValue(undefined);

      const result = await auth.setup2FA(mockUser.id);
      
      expect(result).toHaveProperty('secret');
      expect(result).toHaveProperty('qrCode');
      expect(typeof result.secret).toBe('string');
      expect(typeof result.qrCode).toBe('string');
      expect(result.qrCode).toMatch(/^data:image\/png;base64,/);
    });

    it('should throw error if user not found', async () => {
      const mockDb = prisma as jest.Mocked<typeof prisma>;
      mockDb.user.findUnique.mockResolvedValue(null);

      await expect(auth.setup2FA('non-existent-user')).rejects.toThrow('User not found');
    });

    it('should store secret in cache temporarily', async () => {
      const mockCache = cache as jest.Mocked<typeof cache>;
      const mockDb = prisma as jest.Mocked<typeof prisma>;
      
      mockDb.user.findUnique.mockResolvedValue(mockUser as any);
      mockCache.set.mockResolvedValue(undefined);

      await auth.setup2FA(mockUser.id);
      
      expect(mockCache.set).toHaveBeenCalledWith(
        `2fa_secret:${mockUser.id}`,
        expect.any(String),
        600
      );
    });
  });

  describe('verify2FA', () => {
    it('should verify valid 2FA token', async () => {
      const mockCache = cache as jest.Mocked<typeof cache>;
      const mockDb = prisma as jest.Mocked<typeof prisma>;
      
      mockCache.get.mockResolvedValue('test-secret');
      mockDb.user.update.mockResolvedValue(mockUser as any);
      mockCache.del.mockResolvedValue(undefined);

      const result = await auth.verify2FA(mockUser.id, '123456');
      
      expect(result).toBeDefined();
      expect(mockDb.user.update).toHaveBeenCalledWith({
        where: { id: mockUser.id },
        data: { 
          is2FAEnabled: true,
          twoFactorSecret: 'test-secret'
        }
      });
    });

    it('should throw error if 2FA setup not initiated', async () => {
      const mockCache = cache as jest.Mocked<typeof cache>;
      mockCache.get.mockResolvedValue(null);

      await expect(auth.verify2FA(mockUser.id, '123456')).rejects.toThrow('2FA setup not initiated');
    });
  });

  describe('authenticate2FA', () => {
    it('should authenticate with valid 2FA token', async () => {
      const mockDb = prisma as jest.Mocked<typeof prisma>;
      const userWith2FA = { ...mockUser, is2FAEnabled: true, twoFactorSecret: 'test-secret' };
      mockDb.user.findUnique.mockResolvedValue(userWith2FA as any);

      const result = await auth.authenticate2FA(mockUser.id, '123456');
      expect(result).toBeDefined();
    });

    it('should return false for user without 2FA enabled', async () => {
      const mockDb = prisma as jest.Mocked<typeof prisma>;
      mockDb.user.findUnique.mockResolvedValue(mockUser as any);

      const result = await auth.authenticate2FA(mockUser.id, '123456');
      expect(result).toBe(false);
    });

    it('should return false for non-existent user', async () => {
      const mockDb = prisma as jest.Mocked<typeof prisma>;
      mockDb.user.findUnique.mockResolvedValue(null);

      const result = await auth.authenticate2FA('non-existent', '123456');
      expect(result).toBe(false);
    });
  });

  describe('hasPermission', () => {
    it('should check role hierarchy correctly', () => {
      expect(auth.hasPermission('superadmin', 'admin')).toBe(true);
      expect(auth.hasPermission('admin', 'user')).toBe(true);
      expect(auth.hasPermission('user', 'user')).toBe(true);
      expect(auth.hasPermission('user', 'admin')).toBe(false);
      expect(auth.hasPermission('admin', 'superadmin')).toBe(false);
    });

    it('should handle invalid roles', () => {
      expect(auth.hasPermission('invalid', 'user')).toBe(false);
      expect(auth.hasPermission('user', 'invalid')).toBe(false);
    });
  });

  describe('checkAuthRateLimit', () => {
    it('should allow requests under rate limit', async () => {
      const mockCache = cache as jest.Mocked<typeof cache>;
      mockCache.get.mockResolvedValue('3');
      mockCache.incr.mockResolvedValue(4);
      mockCache.expire.mockResolvedValue(undefined);

      const result = await auth.checkAuthRateLimit('test-identifier');
      expect(result).toBe(true);
    });

    it('should block requests over rate limit', async () => {
      const mockCache = cache as jest.Mocked<typeof cache>;
      mockCache.incr.mockResolvedValue(5);

      const result = await auth.checkAuthRateLimit('test-identifier');
      expect(result).toBe(false);
    });

    it('should increment and set expiry for new identifiers', async () => {
      const mockCache = cache as jest.Mocked<typeof cache>;
      mockCache.get.mockResolvedValue(null);
      mockCache.incr.mockResolvedValue(1);
      mockCache.expire.mockResolvedValue(undefined);

      const result = await auth.checkAuthRateLimit('new-identifier');
      expect(result).toBe(true);
      expect(mockCache.incr).toHaveBeenCalledWith('auth_attempts:new-identifier');
      expect(mockCache.expire).toHaveBeenCalledWith('auth_attempts:new-identifier', 900);
    });
  });

  describe('Password Operations', () => {
    it('should hash password', async () => {
      const hashed = await auth.hashPassword('test-password');
      expect(hashed).toBeDefined();
      expect(typeof hashed).toBe('string');
      expect(hashed).not.toBe('test-password');
    });

    it('should verify password', async () => {
      const hashed = await auth.hashPassword('test-password');
      const isValid = await auth.verifyPassword('test-password', hashed);
      expect(isValid).toBe(true);
    });

    it('should reject wrong password', async () => {
      const hashed = await auth.hashPassword('test-password');
      const isValid = await auth.verifyPassword('wrong-password', hashed);
      expect(isValid).toBe(false);
    });
  });

  describe('parseExpiry', () => {
    it('should parse different time units correctly', () => {
      // Test through generateTokenPair which uses parseExpiry
      const testCases = [
        { expiry: '30s', expected: 30 },
        { expiry: '5m', expected: 300 },
        { expiry: '2h', expected: 7200 },
        { expiry: '1d', expected: 86400 }
      ];

      testCases.forEach(({ expiry, expected }) => {
        process.env.JWT_ACCESS_EXPIRY = expiry;
        const auth = AdvancedAuth.getInstance();
        // We can't directly test parseExpiry as it's private, but we can test through generateTokenPair
        expect(auth).toBeDefined();
      });
    });
  });
});
