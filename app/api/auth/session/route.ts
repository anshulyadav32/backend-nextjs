import { NextResponse } from 'next/server';
import { auth } from '@/auth';

export async function GET() {
  try {
    // Get the current session
    const session = await auth();
    
    if (!session || !session.user) {
      return NextResponse.json(
        { 
          authenticated: false,
          user: null
        },
        { status: 200 }
      );
    }
    
    // Return user info without exposing sensitive data
    return NextResponse.json(
      {
        authenticated: true,
        user: {
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
          image: session.user.image,
          role: session.user.role
        }
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('API Session error:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred' },
      { status: 500 }
    );
  }
}
