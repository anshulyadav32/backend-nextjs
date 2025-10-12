import { NextRequest, NextResponse } from 'next/server';
import { advancedAuth } from '../../../../../lib/auth/advanced';
import { analyticsMiddleware } from '../../../../../gateway/middleware/analytics';

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new NextResponse(
        JSON.stringify({ error: 'Authorization token required' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const token = authHeader.substring(7);
    const payload = await advancedAuth.verifyAccessToken(token);
    
    if (!payload) {
      return new NextResponse(
        JSON.stringify({ error: 'Invalid token' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const body = await request.json();
    const { twoFactorToken } = body;

    if (!twoFactorToken) {
      return new NextResponse(
        JSON.stringify({ error: '2FA token is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Verify 2FA token
    const isValid = await advancedAuth.verify2FA(payload.userId, twoFactorToken);

    if (isValid) {
      // Track successful 2FA setup
      await analyticsMiddleware.trackAuthEvent('2fa_enabled', payload.userId, true, request);

      return new NextResponse(
        JSON.stringify({
          success: true,
          message: '2FA has been enabled successfully'
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    } else {
      // Track failed 2FA verification
      await analyticsMiddleware.trackSecurityEvent('invalid_2fa', {
        userId: payload.userId,
        ip: request.headers.get('x-forwarded-for') || 'unknown'
      }, request);

      return new NextResponse(
        JSON.stringify({
          error: 'Invalid 2FA token',
          message: 'Please try again'
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

  } catch (error) {
    console.error('2FA verification error:', error);
    
    return new NextResponse(
      JSON.stringify({ 
        error: 'Failed to verify 2FA',
        message: error instanceof Error ? error.message : 'Unknown error'
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
