import { NextResponse } from 'next/server';
import { signIn } from '@/auth';
import { DEFAULT_LOGIN_REDIRECT } from '@/lib/routes';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = body;
    
    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // Attempt to sign in
    const signInResult = await signIn('credentials', {
      email,
      password,
      redirect: false,
    });

    // Check for auth errors
    if (signInResult?.error) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // Return success response with auth token details
    return NextResponse.json(
      {
        success: true,
        message: 'Authentication successful',
        redirectUrl: DEFAULT_LOGIN_REDIRECT
      },
      { status: 200 }
    );

  } catch (error) {
    console.error('API Login error:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred' },
      { status: 500 }
    );
  }
}
