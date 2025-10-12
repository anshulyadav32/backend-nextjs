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

    // Setup 2FA
    const { secret, qrCode } = await advancedAuth.setup2FA(payload.userId);

    // Track 2FA setup initiation
    await analyticsMiddleware.trackAuthEvent('2fa_setup_initiated', payload.userId, true, request);

    return new NextResponse(
      JSON.stringify({
        success: true,
        secret,
        qrCode,
        message: 'Scan the QR code with your authenticator app'
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('2FA setup error:', error);
    
    return new NextResponse(
      JSON.stringify({ 
        error: 'Failed to setup 2FA',
        message: error instanceof Error ? error.message : 'Unknown error'
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
