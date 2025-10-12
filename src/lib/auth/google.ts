import { NextRequest, NextResponse } from 'next/server';
import { OAuth2Client } from 'google-auth-library';
import { prisma as db } from '../db';
import { advancedAuth } from './advanced';

export interface GoogleUserInfo {
  id: string;
  email: string;
  name: string;
  picture: string;
  verified_email: boolean;
}

export class GoogleAuth {
  private static instance: GoogleAuth;
  private client: OAuth2Client;

  private constructor() {
    this.client = new OAuth2Client(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET
    );
  }

  public static getInstance(): GoogleAuth {
    if (!GoogleAuth.instance) {
      GoogleAuth.instance = new GoogleAuth();
    }
    return GoogleAuth.instance;
  }

  // Verify Google ID token
  public async verifyIdToken(idToken: string): Promise<GoogleUserInfo | null> {
    try {
      const ticket = await this.client.verifyIdToken({
        idToken,
        audience: process.env.GOOGLE_CLIENT_ID,
      });

      const payload = ticket.getPayload();
      if (!payload) return null;

      return {
        id: payload.sub,
        email: payload.email || '',
        name: payload.name || '',
        picture: payload.picture || '',
        verified_email: payload.email_verified || false
      };
    } catch (error) {
      console.error('Google token verification error:', error);
      return null;
    }
  }

  // Handle Google OAuth callback
  public async handleGoogleCallback(request: NextRequest): Promise<NextResponse> {
    try {
      const { searchParams } = new URL(request.url);
      const code = searchParams.get('code');
      const state = searchParams.get('state');

      if (!code) {
        return new NextResponse(
          JSON.stringify({ error: 'Authorization code not provided' }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // Exchange code for tokens
      const { tokens } = await this.client.getToken(code);
      this.client.setCredentials(tokens);

      // Get user info
      const userInfoResponse = await this.client.request({
        url: 'https://www.googleapis.com/oauth2/v2/userinfo'
      });

      const googleUser = userInfoResponse.data as GoogleUserInfo;

      // Find or create user
      let user = await db.user.findUnique({
        where: { email: googleUser.email }
      });

      if (!user) {
        // Create new user
        user = await db.user.create({
          data: {
            email: googleUser.email,
            name: googleUser.name,
            avatar: googleUser.picture,
            isEmailVerified: googleUser.verified_email,
            provider: 'google',
            providerId: googleUser.id,
            role: 'user' // Default role
          }
        });
      } else {
        // Update existing user
        user = await db.user.update({
          where: { id: user.id },
          data: {
            name: googleUser.name,
            avatar: googleUser.picture,
            isEmailVerified: googleUser.verified_email,
            lastLoginAt: new Date()
          }
        });
      }

      // Generate tokens
      const tokenPair = await advancedAuth.generateTokenPair(user as any);

      // Set HTTP-only cookies
      const response = new NextResponse(
        JSON.stringify({
          success: true,
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            avatar: user.avatar
          }
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        }
      );

      // Set secure HTTP-only cookies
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

      return response;

    } catch (error) {
      console.error('Google OAuth error:', error);
      return new NextResponse(
        JSON.stringify({ 
          error: 'Authentication failed',
          message: 'Unable to authenticate with Google'
        }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }
  }

  // Get Google OAuth URL
  public getAuthUrl(state?: string): string {
    const redirectUri = `${process.env.NEXTAUTH_URL}/api/auth/google/callback`;
    
    return this.client.generateAuthUrl({
      access_type: 'offline',
      scope: [
        'https://www.googleapis.com/auth/userinfo.email',
        'https://www.googleapis.com/auth/userinfo.profile'
      ],
      redirect_uri: redirectUri,
      state: state || crypto.randomUUID()
    });
  }

  // Revoke Google tokens
  public async revokeTokens(accessToken: string): Promise<void> {
    try {
      await this.client.revokeToken(accessToken);
    } catch (error) {
      console.error('Error revoking Google tokens:', error);
    }
  }
}

export const googleAuth = GoogleAuth.getInstance();
