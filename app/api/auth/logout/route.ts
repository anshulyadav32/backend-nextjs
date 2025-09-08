import { NextResponse } from 'next/server';
import { signOut } from '@/auth';

export async function POST() {
  try {
    // Sign out user
    await signOut();
    
    return NextResponse.json(
      {
        success: true,
        message: 'Logged out successfully'
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('API Logout error:', error);
    
    return NextResponse.json(
      { error: 'An unexpected error occurred during logout' },
      { status: 500 }
    );
  }
}
