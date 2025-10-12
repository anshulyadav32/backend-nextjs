import { NextRequest, NextResponse } from 'next/server'
import { authenticateToken, createAuthResponse } from '@/middleware/auth'

export async function GET(request: NextRequest) {
  try {
    const authResult = await authenticateToken(request)
    
    if (authResult instanceof NextResponse) {
      return authResult
    }

    const { user } = authResult
    const response = createAuthResponse(user, { userId: user.id })

    return NextResponse.json(response)

  } catch (error: any) {
    console.error('Get user error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
