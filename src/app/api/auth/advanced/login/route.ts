import { NextRequest, NextResponse } from 'next/server';
import { advancedAuth } from '../../../../lib/auth/advanced';
import { googleAuth } from '../../../../lib/auth/google';
import { analyticsMiddleware } from '../../../../gateway/middleware/analytics';
import { db } from '../../../../lib/db';

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    const body = await request.json();
    const { email, password, googleToken, twoFactorToken } = body;

    let user;
    let isGoogleAuth = false;

    // Handle Google authentication
    if (googleToken) {
      const googleUser = await googleAuth.verifyIdToken(googleToken);
      if (!googleUser) {
        return new NextResponse(
          JSON.stringify({ error: 'Invalid Google token' }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      }

      user = await db.user.findUnique({
        where: { primaryEmail: googleUser.email }
      });

      if (!user) {
        return new NextResponse(
          JSON.stringify({ error: 'User not found. Please register first.' }),
          { status: 404, headers: { 'Content-Type': 'application/json' } }
        );
      }

      isGoogleAuth = true;
    } else {
      // Handle email/password authentication
      if (!email || !password) {
        return new NextResponse(
          JSON.stringify({ error: 'Email and password are required' }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // Check rate limiting
      const clientIP = request.headers.get('x-forwarded-for') || 'unknown';
      const canProceed = await advancedAuth.checkAuthRateLimit(clientIP);
      
      if (!canProceed) {
        await analyticsMiddleware.trackSecurityEvent('rate_limit_exceeded', {
          ip: clientIP,
          endpoint: '/api/auth/advanced/login'
        }, request);

        return new NextResponse(
          JSON.stringify({ 
            error: 'Too many login attempts',
            message: 'Please try again later'
          }),
          { status: 429, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // Find user
      user = await db.user.findUnique({
        where: { primaryEmail: email },
        include: { passwords: true }
      });

      if (!user || !user.passwords) {
        await analyticsMiddleware.trackSecurityEvent('invalid_credentials', {
          email,
          ip: clientIP
        }, request);

        return new NextResponse(
          JSON.stringify({ error: 'Invalid credentials' }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // Verify password
      const isValidPassword = await advancedAuth.verifyPassword(
        password, 
        user.passwords.passwordHash
      );

      if (!isValidPassword) {
        await analyticsMiddleware.trackSecurityEvent('invalid_credentials', {
          email,
          ip: clientIP
        }, request);

        return new NextResponse(
          JSON.stringify({ error: 'Invalid credentials' }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    // Check if 2FA is required
    if (user.is2FAEnabled && !twoFactorToken) {
      return new NextResponse(
        JSON.stringify({ 
          requires2FA: true,
          message: 'Two-factor authentication required'
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Verify 2FA token if provided
    if (user.is2FAEnabled && twoFactorToken) {
      const isValid2FA = await advancedAuth.authenticate2FA(user.id, twoFactorToken);
      
      if (!isValid2FA) {
        await analyticsMiddleware.trackSecurityEvent('invalid_2fa', {
          userId: user.id,
          ip: clientIP
        }, request);

        return new NextResponse(
          JSON.stringify({ error: 'Invalid 2FA token' }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    // Generate token pair
    const tokenPair = await advancedAuth.generateTokenPair(user as any);

    // Update last login
    await db.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() }
    });

    // Track successful login
    await analyticsMiddleware.trackAuthEvent(
      isGoogleAuth ? 'google_login' : 'login',
      user.id,
      true,
      request
    );

    const responseTime = Date.now() - startTime;

    // Create response
    const response = new NextResponse(
      JSON.stringify({
        success: true,
        user: {
          id: user.id,
          email: user.primaryEmail,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          is2FAEnabled: user.is2FAEnabled
        },
        tokens: {
          accessToken: tokenPair.accessToken,
          expiresIn: tokenPair.expiresIn
        }
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      }
    );

    // Set HTTP-only cookies
    response.cookies.set('access_token', tokenPair.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: tokenPair.expiresIn
    });

    response.cookies.set('refresh_token', tokenPair.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 // 7 days
    });

    // Track analytics
    await analyticsMiddleware.trackRequest(request, response, responseTime);

    return response;

  } catch (error) {
    console.error('Login error:', error);
    
    const response = new NextResponse(
      JSON.stringify({ 
        error: 'Internal server error',
        message: 'Login failed'
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );

    await analyticsMiddleware.trackRequest(request, response, Date.now() - startTime, error instanceof Error ? error.message : 'Unknown error');

    return response;
  }
}
