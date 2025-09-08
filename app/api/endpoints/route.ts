import { NextResponse } from 'next/server';

// List all API endpoints with descriptions
export async function GET() {
  // Define the available endpoints
  const endpoints = [
    {
      path: '/api/health',
      method: 'GET',
      description: 'Health check endpoint to verify API is running',
      authentication: 'None'
    },
    {
      path: '/api/auth/[...nextauth]',
      method: 'Various',
      description: 'NextAuth authentication routes (signin, signout, callback, etc)',
      authentication: 'Varies'
    },
    {
      path: '/api/auth/register',
      method: 'POST',
      description: 'Register a new user account',
      authentication: 'None',
      requestBody: {
        name: 'string (optional)',
        email: 'string (required)',
        password: 'string (required)'
      }
    },
    {
      path: '/api/auth/forgot-password',
      method: 'POST',
      description: 'Request password reset email',
      authentication: 'None',
      requestBody: {
        email: 'string (required)'
      }
    },
    {
      path: '/api/auth/reset-password',
      method: 'POST',
      description: 'Reset password with token',
      authentication: 'None',
      requestBody: {
        token: 'string (required)',
        password: 'string (required)'
      }
    },
    {
      path: '/api/auth/send-verification',
      method: 'POST',
      description: 'Send email verification link',
      authentication: 'None',
      requestBody: {
        email: 'string (required)'
      }
    },
    {
      path: '/api/auth/verify-email',
      method: 'GET',
      description: 'Verify email address with token',
      authentication: 'None',
      requestParams: {
        token: 'string (required)'
      }
    },
    {
      path: '/api/auth/login',
      method: 'POST',
      description: 'API-based login endpoint',
      authentication: 'None',
      requestBody: {
        email: 'string (required)',
        password: 'string (required)'
      },
      responseBody: {
        success: 'boolean',
        message: 'string',
        redirectUrl: 'string (optional)'
      }
    },
    {
      path: '/api/auth/logout',
      method: 'POST',
      description: 'API-based logout endpoint',
      authentication: 'Required',
      responseBody: {
        success: 'boolean',
        message: 'string'
      }
    },
    {
      path: '/api/auth/session',
      method: 'GET',
      description: 'Get current user session information',
      authentication: 'Optional',
      responseBody: {
        authenticated: 'boolean',
        user: 'object | null (user information when authenticated)'
      }
    },
    {
      path: '/api/admin',
      method: 'GET',
      description: 'Admin only endpoints',
      authentication: 'Required (admin role)'
    }
  ];

  // Return the endpoint list
  return NextResponse.json(
    {
      apiName: 'NextJS Backend API',
      version: '1.0.0',
      environment: process.env.NODE_ENV,
      endpoints
    },
    { status: 200 }
  );
}
