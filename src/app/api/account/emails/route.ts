import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { authenticateToken } from '@/middleware/auth'

export async function GET(request: NextRequest) {
  try {
    const authResult = await authenticateToken(request)
    
    if (authResult instanceof NextResponse) {
      return authResult
    }

    const { user } = authResult

    const emails = await prisma.email.findMany({
      where: { userId: user.id },
      select: {
        id: true,
        email: true,
        isVerified: true,
        isPrimary: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' }
    })

    return NextResponse.json({ emails })

  } catch (error: any) {
    console.error('Get emails error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
