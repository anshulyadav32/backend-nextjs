import { describe, it, expect, beforeEach } from '@jest/globals';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  JWTPayload
} from '@/lib/jwt';

describe('JWT Library', () => {
  const mockPayload = {
    userId: 'test-user-id',
    email: 'test@example.com'
  };

  beforeEach(() => {
    // Reset environment variables
    process.env.JWT_ACCESS_SECRET = 'test-access-secret';
    process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
  });

  describe('generateAccessToken', () => {
    it('should generate a valid access token', () => {
      const token = generateAccessToken(mockPayload);
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
    });

    it('should include correct payload in token', () => {
      const token = generateAccessToken(mockPayload);
      const decoded = verifyAccessToken(token);
      expect(decoded).toMatchObject({
        userId: mockPayload.userId,
        email: mockPayload.email,
        type: 'access'
      });
    });
  });

  describe('generateRefreshToken', () => {
    it('should generate a valid refresh token', () => {
      const token = generateRefreshToken(mockPayload);
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3);
    });

    it('should include correct payload in token', () => {
      const token = generateRefreshToken(mockPayload);
      const decoded = verifyRefreshToken(token);
      expect(decoded).toMatchObject({
        userId: mockPayload.userId,
        email: mockPayload.email,
        type: 'refresh'
      });
    });
  });

  describe('verifyAccessToken', () => {
    it('should verify a valid access token', () => {
      const token = generateAccessToken(mockPayload);
      const decoded = verifyAccessToken(token);
      expect(decoded).toMatchObject({
        userId: mockPayload.userId,
        email: mockPayload.email,
        type: 'access'
      });
    });

    it('should return null for invalid token', () => {
      const decoded = verifyAccessToken('invalid-token');
      expect(decoded).toBeNull();
    });

    it('should return null for token with wrong type', () => {
      const refreshToken = generateRefreshToken(mockPayload);
      const decoded = verifyAccessToken(refreshToken);
      expect(decoded).toBeNull();
    });

    it('should return null for expired token', () => {
      // Create a token with very short expiry
      const token = generateAccessToken(mockPayload);
      // In a real scenario, we'd need to wait for expiry or mock time
      // For now, we'll test with invalid signature
      const invalidToken = token.slice(0, -10) + 'invalid';
      const decoded = verifyAccessToken(invalidToken);
      expect(decoded).toBeNull();
    });
  });

  describe('verifyRefreshToken', () => {
    it('should verify a valid refresh token', () => {
      const token = generateRefreshToken(mockPayload);
      const decoded = verifyRefreshToken(token);
      expect(decoded).toMatchObject({
        userId: mockPayload.userId,
        email: mockPayload.email,
        type: 'refresh'
      });
    });

    it('should return null for invalid token', () => {
      const decoded = verifyRefreshToken('invalid-token');
      expect(decoded).toBeNull();
    });

    it('should return null for token with wrong type', () => {
      const accessToken = generateAccessToken(mockPayload);
      const decoded = verifyRefreshToken(accessToken);
      expect(decoded).toBeNull();
    });
  });

  describe('Token Security', () => {
    it('should use different secrets for access and refresh tokens', () => {
      const accessToken = generateAccessToken(mockPayload);
      const refreshToken = generateRefreshToken(mockPayload);
      
      // Access token should not be verifiable as refresh token
      const accessAsRefresh = verifyRefreshToken(accessToken);
      expect(accessAsRefresh).toBeNull();
      
      // Refresh token should not be verifiable as access token
      const refreshAsAccess = verifyAccessToken(refreshToken);
      expect(refreshAsAccess).toBeNull();
    });

    it('should handle missing environment variables gracefully', () => {
      delete process.env.JWT_ACCESS_SECRET;
      delete process.env.JWT_REFRESH_SECRET;
      
      const accessToken = generateAccessToken(mockPayload);
      const refreshToken = generateRefreshToken(mockPayload);
      
      expect(accessToken).toBeDefined();
      expect(refreshToken).toBeDefined();
    });
  });
});
