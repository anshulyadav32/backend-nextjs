import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { generateAccessToken, generateRefreshToken, verifyAccessToken, verifyRefreshToken } from '@/lib/jwt';

describe('JWT Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generateAccessToken', () => {
    it('should generate a valid access token', () => {
      const payload = {
        userId: 'user123',
        email: 'test@example.com',
        role: 'user'
      };

      const token = generateAccessToken(payload);
      
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
    });

    it('should generate different tokens for different payloads', () => {
      const payload1 = { userId: 'user1', email: 'user1@example.com', role: 'user' };
      const payload2 = { userId: 'user2', email: 'user2@example.com', role: 'admin' };

      const token1 = generateAccessToken(payload1);
      const token2 = generateAccessToken(payload2);

      expect(token1).not.toBe(token2);
    });
  });

  describe('generateRefreshToken', () => {
    it('should generate a valid refresh token', () => {
      const payload = {
        userId: 'user123',
        tokenId: 'token123'
      };

      const token = generateRefreshToken(payload);
      
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3);
    });
  });

  describe('verifyAccessToken', () => {
    it('should verify a valid access token', () => {
      const payload = {
        userId: 'user123',
        email: 'test@example.com',
        role: 'user'
      };

      const token = generateAccessToken(payload);
      const decoded = verifyAccessToken(token);

      expect(decoded).toBeDefined();
      expect(decoded?.userId).toBe(payload.userId);
      expect(decoded?.email).toBe(payload.email);
      expect(decoded?.role).toBe(payload.role);
    });

    it('should return null for invalid token', () => {
      const invalidToken = 'invalid.token.here';
      const decoded = verifyAccessToken(invalidToken);

      expect(decoded).toBeNull();
    });

    it('should return null for expired token', () => {
      // Mock Date.now to simulate expired token
      const originalDateNow = Date.now;
      const mockTime = 1704067200000; // Fixed timestamp
      Date.now = jest.fn(() => mockTime + 3600000); // 1 hour in future

      const payload = { userId: 'user123', email: 'test@example.com', role: 'user' };
      const token = generateAccessToken(payload);
      
      // Restore original Date.now
      Date.now = originalDateNow;
      
      const decoded = verifyAccessToken(token);
      expect(decoded).toBeNull();
    });
  });

  describe('verifyRefreshToken', () => {
    it('should verify a valid refresh token', () => {
      const payload = {
        userId: 'user123',
        tokenId: 'token123'
      };

      const token = generateRefreshToken(payload);
      const decoded = verifyRefreshToken(token);

      expect(decoded).toBeDefined();
      expect(decoded?.userId).toBe(payload.userId);
      expect(decoded?.tokenId).toBe(payload.tokenId);
    });

    it('should return null for invalid refresh token', () => {
      const invalidToken = 'invalid.refresh.token';
      const decoded = verifyRefreshToken(invalidToken);

      expect(decoded).toBeNull();
    });
  });
});
