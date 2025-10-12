import { NextRequest, NextResponse } from 'next/server';
import { verifyAccessToken, TokenPayload } from '@/lib/jwt';
import { prisma } from '@/lib/db';

export interface AuthResult {
  success: boolean;
  user?: {
    id: string;
    primaryEmail: string;
    firstName: string;
    lastName: string;
    role: string;
    isEmailVerified: boolean;
    is2FAEnabled: boolean;
    hasPassword: boolean;
    emails: any[];
    passwords: any[];
    passkeys: any[];
    createdAt: Date;
    updatedAt: Date;
  };
  token?: TokenPayload;
  payload?: TokenPayload;
  error?: string;
}

export interface AuthenticatedRequest extends NextRequest {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

/**
 * Authentication middleware
 */
export async function authMiddleware(request: NextRequest): Promise<NextResponse | null> {
  try {
    // Get authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Missing or invalid authorization header' },
        { status: 401 }
      );
    }

    // Extract token
    const token = authHeader.substring(7);
    
    // Verify token
    const payload = verifyAccessToken(token);
    if (!payload) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        email: true,
        role: true,
        isEmailVerified: true,
        is2FAEnabled: true
      }
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 401 }
      );
    }

    // Add user to request
    (request as AuthenticatedRequest).user = {
      id: user.id,
      email: user.email,
      role: user.role
    };

    return null; // Continue to next middleware/route
  } catch (error) {
    console.error('Auth middleware error:', error);
    return NextResponse.json(
      { error: 'Authentication failed' },
      { status: 500 }
    );
  }
}

/**
 * Role-based access control middleware
 */
export function requireRole(allowedRoles: string[]) {
  return async (request: NextRequest): Promise<NextResponse | null> => {
    const authResult = await authMiddleware(request);
    if (authResult) {
      return authResult;
    }

    const user = (request as AuthenticatedRequest).user;
    if (!user || !allowedRoles.includes(user.role)) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    return null;
  };
}

/**
 * Email verification required middleware
 */
export async function requireEmailVerification(request: NextRequest): Promise<NextResponse | null> {
  const authResult = await authMiddleware(request);
  if (authResult) {
    return authResult;
  }

  const user = await prisma.user.findUnique({
    where: { id: (request as AuthenticatedRequest).user!.id },
    select: { isEmailVerified: true }
  });

  if (!user?.isEmailVerified) {
    return NextResponse.json(
      { error: 'Email verification required' },
      { status: 403 }
    );
  }

  return null;
}

/**
 * 2FA required middleware
 */
export async function require2FA(request: NextRequest): Promise<NextResponse | null> {
  const authResult = await authMiddleware(request);
  if (authResult) {
    return authResult;
  }

  const user = await prisma.user.findUnique({
    where: { id: (request as AuthenticatedRequest).user!.id },
    select: { is2FAEnabled: true }
  });

  if (!user?.is2FAEnabled) {
    return NextResponse.json(
      { error: 'Two-factor authentication required' },
      { status: 403 }
    );
  }

  return null;
}

/**
 * Optional authentication middleware
 */
export async function optionalAuth(request: NextRequest): Promise<NextResponse | null> {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null; // No auth provided, continue
    }

    const token = authHeader.substring(7);
    const payload = verifyAccessToken(token);
    
    if (payload) {
      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
        select: {
          id: true,
          email: true,
          role: true
        }
      });

      if (user) {
        (request as AuthenticatedRequest).user = {
          id: user.id,
          email: user.email,
          role: user.role
        };
      }
    }

    return null; // Always continue
  } catch (error) {
    console.error('Optional auth error:', error);
    return null; // Continue even on error
  }
}

/**
 * Authenticate token middleware
 */
export async function authenticateToken(request: NextRequest): Promise<AuthResult> {
  try {
    const authHeader = request.headers.get('authorization');
    
    if (!authHeader) {
      return {
        success: false,
        error: 'No token provided'
      };
    }

    if (!authHeader.startsWith('Bearer ')) {
      return {
        success: false,
        error: 'Invalid token format'
      };
    }

    const token = authHeader.substring(7);
    const payload = verifyAccessToken(token);
    
    if (!payload) {
      return {
        success: false,
        error: 'Invalid token'
      };
    }

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: {
        emails: true,
        passwords: true,
        passkeys: true
      }
    });

    if (!user) {
      return {
        success: false,
        error: 'User not found'
      };
    }

    return createAuthResponse(user, payload);
  } catch (error) {
    console.error('Auth middleware error:', error);
    return {
      success: false,
      error: 'Authentication failed'
    };
  }
}

/**
 * Create authentication response
 */
export function createAuthResponse(user: any, token: TokenPayload): AuthResult {
  return {
    success: true,
    user: {
      id: user.id,
      primaryEmail: user.emails?.find((e: any) => e.isPrimary)?.email || user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      hasPassword: Boolean(user.passwords && user.passwords.length > 0),
      emails: user.emails || [],
      passwords: user.passwords,
      passkeys: user.passkeys || []
    },
    token,
    payload: token
  };
}