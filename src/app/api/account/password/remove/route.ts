import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { authenticateToken } from '@/middleware/auth'

export async function DELETE(request: NextRequest) {
  try {
    const authResult = await authenticateToken(request)
    
    if (authResult instanceof NextResponse) {
      return authResult
    }

    const { user } = authResult

    // Check if user has passkeys
    const passkeysCount = await prisma.passkey.count({
      where: { userId: user.id }
    })

    if (passkeysCount === 0) {
      return NextResponse.json(
        { error: 'Cannot remove password. You must have at least one passkey registered.' },
        { status: 400 }
      )
    }

    // Delete password
    await prisma.password.delete({
      where: { userId: user.id }
    })

    return NextResponse.json({
      message: 'Password removed successfully'
    })

  } catch (error: any) {
    console.error('Remove password error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
