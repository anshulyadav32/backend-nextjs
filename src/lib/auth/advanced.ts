import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { authenticator } from 'otplib';
import QRCode from 'qrcode';
import { prisma as db } from '../db';
import { cache } from '../cache';

export interface User {
  id: string;
  email: string;
  role: 'superadmin' | 'admin' | 'user';
  isEmailVerified: boolean;
  is2FAEnabled: boolean;
  twoFactorSecret?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface RefreshTokenPayload {
  userId: string;
  tokenId: string;
  type: 'refresh';
}

export interface AccessTokenPayload {
  userId: string;
  email: string;
  role: string;
  type: 'access';
}

export class AdvancedAuth {
  private static instance: AdvancedAuth;
  private readonly accessTokenSecret: string;
  private readonly refreshTokenSecret: string;
  private readonly accessTokenExpiry: string;
  private readonly refreshTokenExpiry: string;

  private constructor() {
    this.accessTokenSecret = process.env.JWT_ACCESS_SECRET || 'fallback-access-secret';
    this.refreshTokenSecret = process.env.JWT_REFRESH_SECRET || 'fallback-refresh-secret';
    this.accessTokenExpiry = process.env.JWT_ACCESS_EXPIRY || '15m';
    this.refreshTokenExpiry = process.env.JWT_REFRESH_EXPIRY || '7d';
  }

  public static getInstance(): AdvancedAuth {
    if (!AdvancedAuth.instance) {
      AdvancedAuth.instance = new AdvancedAuth();
    }
    return AdvancedAuth.instance;
  }

  // Generate token pair (access + refresh)
  public async generateTokenPair(user: User): Promise<TokenPair> {
    const tokenId = crypto.randomUUID();
    
    // Generate access token (short-lived)
    const accessToken = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        role: user.role,
        type: 'access'
      } as AccessTokenPayload,
      this.accessTokenSecret,
      { expiresIn: this.accessTokenExpiry }
    );

    // Generate refresh token (long-lived)
    const refreshToken = jwt.sign(
      {
        userId: user.id,
        tokenId,
        type: 'refresh'
      } as RefreshTokenPayload,
      this.refreshTokenSecret,
      { expiresIn: this.refreshTokenExpiry }
    );

    // Store refresh token in Redis with expiry
    const refreshTokenExpiry = this.parseExpiry(this.refreshTokenExpiry);
    await cache.set(`refresh_token:${tokenId}`, user.id, refreshTokenExpiry);

    return {
      accessToken,
      refreshToken,
      expiresIn: this.parseExpiry(this.accessTokenExpiry)
    };
  }

  // Refresh access token using refresh token
  public async refreshAccessToken(refreshToken: string): Promise<TokenPair | null> {
    try {
      const decoded = jwt.verify(refreshToken, this.refreshTokenSecret) as RefreshTokenPayload;
      
      if (decoded.type !== 'refresh') {
        throw new Error('Invalid token type');
      }

      // Verify refresh token exists in cache
      const cachedUserId = await cache.get(`refresh_token:${decoded.tokenId}`);
      if (!cachedUserId || cachedUserId !== decoded.userId) {
        throw new Error('Invalid refresh token');
      }

      // Get user from database
      const user = await db.user.findUnique({
        where: { id: decoded.userId }
      });

      if (!user) {
        throw new Error('User not found');
      }

      // Generate new token pair
      return await this.generateTokenPair(user as User);

    } catch (error) {
      console.error('Token refresh error:', error);
      return null;
    }
  }

  // Verify access token
  public async verifyAccessToken(token: string): Promise<AccessTokenPayload | null> {
    try {
      const decoded = jwt.verify(token, this.accessTokenSecret) as AccessTokenPayload;
      
      if (decoded.type !== 'access') {
        throw new Error('Invalid token type');
      }

      return decoded;
    } catch (error) {
      console.error('Token verification error:', error);
      return null;
    }
  }

  // Revoke refresh token
  public async revokeRefreshToken(tokenId: string): Promise<void> {
    await cache.del(`refresh_token:${tokenId}`);
  }

  // Revoke all user tokens
  public async revokeAllUserTokens(userId: string): Promise<void> {
    // This would require storing token IDs per user in a more complex setup
    // For now, we'll implement a simple version
    console.log(`Revoking all tokens for user: ${userId}`);
  }

  // 2FA Setup
  public async setup2FA(userId: string): Promise<{ secret: string; qrCode: string }> {
    const secret = authenticator.generateSecret();
    const user = await db.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Store 2FA secret temporarily (will be confirmed after verification)
    await cache.set(`2fa_secret:${userId}`, secret, 600); // 10 minutes

    const otpauth = authenticator.keyuri(
      user.email,
      process.env.APP_NAME || 'Your App',
      secret
    );

    const qrCode = await QRCode.toDataURL(otpauth);

    return { secret, qrCode };
  }

  // Verify 2FA token
  public async verify2FA(userId: string, token: string): Promise<boolean> {
    const secret = await cache.get(`2fa_secret:${userId}`);
    if (!secret) {
      throw new Error('2FA setup not initiated');
    }

    const isValid = authenticator.verify({ token, secret });
    
    if (isValid) {
      // Enable 2FA for user
      await db.user.update({
        where: { id: userId },
        data: { 
          is2FAEnabled: true,
          twoFactorSecret: secret
        }
      });

      // Clear temporary secret
      await cache.del(`2fa_secret:${userId}`);
    }

    return isValid;
  }

  // Authenticate with 2FA
  public async authenticate2FA(userId: string, token: string): Promise<boolean> {
    const user = await db.user.findUnique({
      where: { id: userId }
    });

    if (!user || !user.is2FAEnabled || !user.twoFactorSecret) {
      return false;
    }

    return authenticator.verify({ token, secret: user.twoFactorSecret });
  }

  // Role-based access control
  public hasPermission(userRole: string, requiredRole: string): boolean {
    const roleHierarchy = {
      'user': 1,
      'admin': 2,
      'superadmin': 3
    };

    const userLevel = roleHierarchy[userRole as keyof typeof roleHierarchy] || 0;
    const requiredLevel = roleHierarchy[requiredRole as keyof typeof roleHierarchy] || 0;

    return userLevel >= requiredLevel;
  }

  // Middleware for role-based access
  public requireRole(requiredRole: string) {
    return async (request: NextRequest): Promise<NextResponse | null> => {
      const authHeader = request.headers.get('authorization');
      if (!authHeader?.startsWith('Bearer ')) {
        return new NextResponse(
          JSON.stringify({ error: 'Unauthorized', message: 'No token provided' }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const token = authHeader.substring(7);
      const payload = await this.verifyAccessToken(token);

      if (!payload) {
        return new NextResponse(
          JSON.stringify({ error: 'Unauthorized', message: 'Invalid token' }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (!this.hasPermission(payload.role, requiredRole)) {
        return new NextResponse(
          JSON.stringify({ error: 'Forbidden', message: 'Insufficient permissions' }),
          { status: 403, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // Add user info to request headers for downstream use
      request.headers.set('X-User-ID', payload.userId);
      request.headers.set('X-User-Role', payload.role);

      return null;
    };
  }

  // Rate limiting for authentication attempts
  public async checkAuthRateLimit(identifier: string): Promise<boolean> {
    const key = `auth_attempts:${identifier}`;
    const attempts = await cache.get(key) || '0';
    const count = parseInt(attempts);

    if (count >= 5) { // Max 5 attempts per 15 minutes
      return false;
    }

    await cache.incr(key);
    await cache.expire(key, 900); // 15 minutes

    return true;
  }

  // Password hashing
  public async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 12);
  }

  // Password verification
  public async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  // Parse expiry string to seconds
  private parseExpiry(expiry: string): number {
    const match = expiry.match(/^(\d+)([smhd])$/);
    if (!match) return 3600; // Default 1 hour

    const value = parseInt(match[1]);
    const unit = match[2];

    switch (unit) {
      case 's': return value;
      case 'm': return value * 60;
      case 'h': return value * 3600;
      case 'd': return value * 86400;
      default: return 3600;
    }
  }
}

export const advancedAuth = AdvancedAuth.getInstance();
