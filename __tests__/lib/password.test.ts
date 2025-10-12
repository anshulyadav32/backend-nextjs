import { describe, it, expect } from '@jest/globals';
import {
  hashPassword,
  verifyPassword,
  validatePasswordStrength
} from '@/lib/password';

describe('Password Library', () => {
  const testPassword = 'TestPassword123!';
  const weakPassword = '123';
  const strongPassword = 'StrongPassword123!';

  describe('hashPassword', () => {
    it('should hash a password', async () => {
      const hashed = await hashPassword(testPassword);
      expect(hashed).toBeDefined();
      expect(typeof hashed).toBe('string');
      expect(hashed).not.toBe(testPassword);
    });

    it('should produce different hashes for the same password', async () => {
      const hash1 = await hashPassword(testPassword);
      const hash2 = await hashPassword(testPassword);
      expect(hash1).not.toBe(hash2);
    });

    it('should handle empty password', async () => {
      const hashed = await hashPassword('');
      expect(hashed).toBeDefined();
      expect(typeof hashed).toBe('string');
    });
  });

  describe('verifyPassword', () => {
    it('should verify correct password', async () => {
      const hashed = await hashPassword(testPassword);
      const isValid = await verifyPassword(testPassword, hashed);
      expect(isValid).toBe(true);
    });

    it('should reject incorrect password', async () => {
      const hashed = await hashPassword(testPassword);
      const isValid = await verifyPassword('wrongpassword', hashed);
      expect(isValid).toBe(false);
    });

    it('should handle empty password verification', async () => {
      const hashed = await hashPassword(testPassword);
      const isValid = await verifyPassword('', hashed);
      expect(isValid).toBe(false);
    });

    it('should handle empty hash', async () => {
      const isValid = await verifyPassword(testPassword, '');
      expect(isValid).toBe(false);
    });
  });

  describe('validatePasswordStrength', () => {
    it('should validate strong password', () => {
      const result = validatePasswordStrength(strongPassword);
      expect(result.isValid).toBe(true);
      expect(result.message).toBeUndefined();
    });

    it('should reject password that is too short', () => {
      const result = validatePasswordStrength(weakPassword);
      expect(result.isValid).toBe(false);
      expect(result.message).toContain('at least 8 characters');
    });

    it('should reject password without uppercase letter', () => {
      const password = 'lowercase123!';
      const result = validatePasswordStrength(password);
      expect(result.isValid).toBe(false);
      expect(result.message).toContain('uppercase letter');
    });

    it('should reject password without lowercase letter', () => {
      const password = 'UPPERCASE123!';
      const result = validatePasswordStrength(password);
      expect(result.isValid).toBe(false);
      expect(result.message).toContain('lowercase letter');
    });

    it('should reject password without number', () => {
      const password = 'NoNumbers!';
      const result = validatePasswordStrength(password);
      expect(result.isValid).toBe(false);
      expect(result.message).toContain('number');
    });

    it('should handle edge cases', () => {
      const emptyResult = validatePasswordStrength('');
      expect(emptyResult.isValid).toBe(false);
      expect(emptyResult.message).toContain('at least 8 characters');

      const whitespaceResult = validatePasswordStrength('   ');
      expect(whitespaceResult.isValid).toBe(false);
      expect(whitespaceResult.message).toContain('at least 8 characters');
    });

    it('should validate various strong passwords', () => {
      const strongPasswords = [
        'Password123!',
        'MySecure123',
        'Test1234',
        'ComplexP@ss1'
      ];

      strongPasswords.forEach(password => {
        const result = validatePasswordStrength(password);
        expect(result.isValid).toBe(true);
      });
    });
  });

  describe('Password Security', () => {
    it('should use bcrypt for hashing', async () => {
      const hashed = await hashPassword(testPassword);
      // bcrypt hashes start with $2a$, $2b$, or $2y$
      expect(hashed).toMatch(/^\$2[aby]\$/);
    });

    it('should have consistent salt rounds', async () => {
      const hash1 = await hashPassword(testPassword);
      const hash2 = await hashPassword(testPassword);
      
      // Extract salt rounds from hash
      const rounds1 = parseInt(hash1.split('$')[2]);
      const rounds2 = parseInt(hash2.split('$')[2]);
      
      expect(rounds1).toBe(rounds2);
      expect(rounds1).toBeGreaterThanOrEqual(10); // Should be at least 10 rounds
    });
  });
});
