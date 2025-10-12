import { prisma } from '@/lib/db';
import { cache } from '@/lib/cache';
import { generateAccessToken, generateRefreshToken, verifyAccessToken, verifyRefreshToken } from '@/lib/jwt';
import { hashPassword, verifyPassword } from '@/lib/password';
import { sendEmail } from '@/lib/email';
import { authenticator } from 'otplib';
import QRCode from 'qrcode';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  isEmailVerified: boolean;
  is2FAEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthResult {
  success: boolean;
  user?: User;
  accessToken?: string;
  refreshToken?: string;
  message?: string;
}

export interface TwoFactorSetup {
  secret: string;
  qrCode: string;
  backupCodes: string[];
}

class AdvancedAuth {
  private static instance: AdvancedAuth;

  private constructor() {}

  public static getInstance(): AdvancedAuth {
    if (!AdvancedAuth.instance) {
      AdvancedAuth.instance = new AdvancedAuth();
    }
    return AdvancedAuth.instance;
  }

  /**
   * Register new user
   */
  async register(email: string, password: string, firstName: string, lastName: string): Promise<AuthResult> {
    try {
      // Check if user already exists
      const existingUser = await prisma.user.findUnique({
        where: { email }
      });

      if (existingUser) {
        return {
          success: false,
          message: 'User already exists'
        };
      }

      // Hash password
      const hashedPassword = await hashPassword(password);

      // Create user
      const user = await prisma.user.create({
        data: {
          email,
          firstName,
          lastName,
          role: 'user',
          isEmailVerified: false,
          is2FAEnabled: false,
          password: {
            create: {
              hash: hashedPassword
            }
          }
        }
      });

      // Generate tokens
      const accessToken = generateAccessToken({
        userId: user.id,
        email: user.email,
        role: user.role
      });

      const refreshToken = generateRefreshToken({
        userId: user.id,
        tokenId: crypto.randomUUID()
      });

      // Store refresh token in database
      await prisma.refreshToken.create({
        data: {
          token: refreshToken,
          userId: user.id,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
        }
      });

      // Also store in cache for quick access
      await cache.set(`refresh_token:${user.id}`, user.id, 7 * 24 * 60 * 60); // 7 days

    return {
        success: true,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          isEmailVerified: user.isEmailVerified,
          is2FAEnabled: user.is2FAEnabled,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        },
      accessToken,
        refreshToken
      };
    } catch (error) {
      console.error('Registration error:', error);
      return {
        success: false,
        message: 'Registration failed'
      };
    }
  }

  /**
   * Login user
   */
  async login(email: string, password: string): Promise<AuthResult> {
    try {
      // Find user
      const user = await prisma.user.findUnique({
        where: { email },
        include: { password: true }
      });

      if (!user || !user.password) {
        return {
          success: false,
          message: 'Invalid credentials'
        };
      }

      // Verify password
      const isValidPassword = await verifyPassword(password, user.password.hash);
      if (!isValidPassword) {
        return {
          success: false,
          message: 'Invalid credentials'
        };
      }

      // Check rate limiting
      const rateLimitKey = `login_attempts:${user.id}`;
      const attempts = await cache.incr(rateLimitKey);
      await cache.expire(rateLimitKey, 900); // 15 minutes

      if (attempts > 5) {
        return {
          success: false,
          message: 'Too many login attempts. Please try again later.'
        };
      }

      // Generate tokens
      const accessToken = generateAccessToken({
        userId: user.id,
        email: user.email,
        role: user.role
      });

      const refreshToken = generateRefreshToken({
        userId: user.id,
        tokenId: crypto.randomUUID()
      });

      // Store refresh token
      await prisma.refreshToken.create({
        data: {
          token: refreshToken,
          userId: user.id,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
        }
      });

      // Clear rate limit on successful login
      await cache.del(rateLimitKey);

      return {
        success: true,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          isEmailVerified: user.isEmailVerified,
          is2FAEnabled: user.is2FAEnabled,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt
        },
        accessToken,
        refreshToken
      };
    } catch (error) {
      console.error('Login error:', error);
      return {
        success: false,
        message: 'Login failed'
      };
    }
  }

  /**
   * Setup 2FA
   */
  async setup2FA(userId: string): Promise<TwoFactorSetup | null> {
    try {
      // Check if user exists
      const user = await prisma.user.findUnique({
        where: { id: userId }
      });

      if (!user) {
        throw new Error('User not found');
      }

      const secret = authenticator.generateSecret();
      const qrCode = await QRCode.toDataURL(authenticator.keyuri('user@example.com', 'API Gateway', secret));
      
      // Generate backup codes
      const backupCodes = Array.from({ length: 10 }, () => 
        Math.random().toString(36).substring(2, 8).toUpperCase()
      );

      // Store secret in cache temporarily
      await cache.set(`2fa_secret:${userId}`, secret, 600); // 10 minutes
      await cache.set(`2fa_backup:${userId}`, JSON.stringify(backupCodes), 600);

      return {
        secret,
        qrCode,
        backupCodes
      };
    } catch (error) {
      console.error('2FA setup error:', error);
      throw error;
    }
  }

  /**
   * Verify 2FA setup
   */
  async verify2FASetup(userId: string, token: string): Promise<boolean> {
    try {
      const secret = await cache.get(`2fa_secret:${userId}`);
      if (!secret) {
        return false;
      }

      const isValid = authenticator.verify({ token, secret });
      if (isValid) {
        // Store secret in database
        await prisma.user.update({
          where: { id: userId },
          data: { 
            twoFactorSecret: secret,
            is2FAEnabled: true 
          }
        });

        // Clean up cache
        await cache.del(`2fa_secret:${userId}`);
        await cache.del(`2fa_backup:${userId}`);
      }

      return isValid;
    } catch (error) {
      console.error('2FA verification error:', error);
      return false;
    }
  }

  /**
   * Verify 2FA token
   */
  async verify2FA(userId: string, token: string): Promise<boolean> {
    try {
    const secret = await cache.get(`2fa_secret:${userId}`);
    if (!secret) {
      throw new Error('2FA setup not initiated');
    }

      const isValid = authenticator.verify({
        token,
        secret
      });
    
    if (isValid) {
        // Store in database
        await prisma.user.update({
        where: { id: userId },
        data: { 
          is2FAEnabled: true,
          twoFactorSecret: secret
        }
      });
    }

    return isValid;
    } catch (error) {
      console.error('2FA verification error:', error);
      throw error;
    }
  }

  /**
   * Check user permissions
   */
  hasPermission(userRole: string, requiredRole: string): boolean {
    try {
      // Role hierarchy
      const roleHierarchy = {
        superadmin: ['admin', 'user'],
        admin: ['user'],
        user: []
      };

      if (userRole === requiredRole) {
        return true;
      }

      return roleHierarchy[userRole as keyof typeof roleHierarchy]?.includes(requiredRole) || false;
    } catch (error) {
      console.error('Permission check error:', error);
      return false;
    }
  }

  /**
   * Generate token pair
   */
  async generateTokenPair(user: User): Promise<{ accessToken: string; refreshToken: string; expiresIn: number }> {
    const accessToken = generateAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role
    });

    const refreshToken = generateRefreshToken({
      userId: user.id,
      tokenId: crypto.randomUUID()
    });

    // Store refresh token in database
    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
      }
    });

    // Also store in cache for quick access
    await cache.set(`refresh_token:${user.id}`, user.id, 7 * 24 * 60 * 60); // 7 days

    return {
      accessToken,
      refreshToken,
      expiresIn: 15 * 60 // 15 minutes in seconds
    };
  }

  /**
   * Verify access token
   */
  async verifyAccessToken(token: string): Promise<TokenPayload | null> {
    return verifyAccessToken(token);
  }

  /**
   * Refresh access token
   */
  async refreshAccessToken(refreshToken: string): Promise<{ accessToken: string; refreshToken: string } | null> {
    const payload = verifyRefreshToken(refreshToken);
      if (!payload) {
      return null;
    }

    // Check if token exists in cache
    const cachedUserId = await cache.get(`refresh_token:${payload.userId}`);
    if (!cachedUserId || cachedUserId !== payload.userId) {
      return null;
    }

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { id: payload.userId }
    });

    if (!user) {
      return null;
    }

    // Generate new access token
    const newAccessToken = generateAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role
    });

    // Generate new refresh token
    const newRefreshToken = generateRefreshToken({
      userId: user.id,
      tokenId: crypto.randomUUID()
    });

    // Update cache with new refresh token
    await cache.set(`refresh_token:${user.id}`, user.id, 7 * 24 * 60 * 60); // 7 days

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken
    };
  }

  /**
   * Revoke refresh token
   */
  async revokeRefreshToken(tokenId: string): Promise<void> {
    await cache.del(`refresh_token:${tokenId}`);
  }

  /**
   * Hash password
   */
  async hashPassword(password: string): Promise<string> {
    return hashPassword(password);
  }

  /**
   * Verify password
   */
  async verifyPassword(password: string, hash: string): Promise<boolean> {
    return verifyPassword(password, hash);
  }

  /**
   * Authenticate user with password
   */
  async authenticateUser(user: User, password: string, hash: string): Promise<AuthResult> {
    const isValidPassword = await this.verifyPassword(password, hash);
    
    if (!isValidPassword) {
      return {
        success: false,
        message: 'Invalid credentials'
      };
    }

    if (user.is2FAEnabled) {
      return {
        success: false,
        requires2FA: true,
        message: '2FA required'
      };
    }

    const tokenPair = await this.generateTokenPair(user);
    
    return {
      success: true,
      user,
      accessToken: tokenPair.accessToken,
      refreshToken: tokenPair.refreshToken,
      message: 'Authentication successful'
    };
  }

  /**
   * Check authentication rate limit
   */
  async checkAuthRateLimit(identifier: string): Promise<boolean> {
    const key = `auth_attempts:${identifier}`;
    const attempts = await cache.incr(key);
    
    if (attempts === 1) {
      await cache.expire(key, 900); // 15 minutes
    }

    // Allow up to 4 attempts per 15 minutes (block on 5th attempt)
    return attempts < 5;
  }

  /**
   * Authenticate 2FA
   */
  async authenticate2FA(userId: string, token: string): Promise<boolean> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId }
      });

      if (!user || !user.is2FAEnabled) {
        return false;
      }

      // Get 2FA secret from cache
      const secret = await cache.get(`2fa_secret:${userId}`);
      if (!secret) {
      return false;
    }

      // Verify TOTP token
      const isValid = authenticator.verify({
        token,
        secret
      });

      return isValid;
    } catch (error) {
      console.error('2FA authentication error:', error);
      return false;
    }
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken: string): Promise<AuthResult> {
    try {
      const payload = verifyRefreshToken(refreshToken);
      if (!payload) {
        return {
          success: false,
          message: 'Invalid refresh token'
        };
      }

      // Check if token exists in database
      const tokenRecord = await prisma.refreshToken.findUnique({
        where: { token: refreshToken },
        include: { user: true }
      });

      if (!tokenRecord || tokenRecord.expiresAt < new Date()) {
        return {
          success: false,
          message: 'Invalid or expired refresh token'
        };
      }

      // Generate new access token
      const accessToken = generateAccessToken({
        userId: tokenRecord.user.id,
        email: tokenRecord.user.email,
        role: tokenRecord.user.role
      });

      return {
        success: true,
        accessToken
      };
    } catch (error) {
      console.error('Token refresh error:', error);
      return {
        success: false,
        message: 'Token refresh failed'
      };
    }
  }
}

// Create instance for exports
const advancedAuthInstance = new AdvancedAuth();

// Export individual methods for direct use with unique names
export const generateTokenPair = advancedAuthInstance.generateTokenPair.bind(advancedAuthInstance);
export const verifyAccessTokenAdvanced = advancedAuthInstance.verifyAccessToken.bind(advancedAuthInstance);
export const refreshAccessTokenAdvanced = advancedAuthInstance.refreshAccessToken.bind(advancedAuthInstance);
export const revokeRefreshToken = advancedAuthInstance.revokeRefreshToken.bind(advancedAuthInstance);
export const hashPasswordAdvanced = advancedAuthInstance.hashPassword.bind(advancedAuthInstance);
export const verifyPasswordAdvanced = advancedAuthInstance.verifyPassword.bind(advancedAuthInstance);
export const checkAuthRateLimit = advancedAuthInstance.checkAuthRateLimit.bind(advancedAuthInstance);
export const authenticate2FA = advancedAuthInstance.authenticate2FA.bind(advancedAuthInstance);
export const setup2FA = advancedAuthInstance.setup2FA.bind(advancedAuthInstance);
export const verify2FA = advancedAuthInstance.verify2FA.bind(advancedAuthInstance);
export const hasPermission = advancedAuthInstance.hasPermission.bind(advancedAuthInstance);

// Export instance as advancedAuth
export const advancedAuth = advancedAuthInstance;

export { AdvancedAuth };
export default AdvancedAuth;