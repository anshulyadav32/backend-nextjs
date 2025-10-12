import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { authenticateToken } from '@/middleware/auth'

export async function DELETE(
  request: NextRequest,
  { params }: { params: { passkeyId: string } }
) {
  try {
    const authResult = await authenticateToken(request)
    
    if (authResult instanceof NextResponse) {
      return authResult
    }

    const { user } = authResult
    const { passkeyId } = params

    // Check if passkey belongs to user
    const passkey = await prisma.passkey.findFirst({
      where: {
        id: passkeyId,
        userId: user.id,
      }
    })

    if (!passkey) {
      return NextResponse.json(
        { error: 'Passkey not found' },
        { status: 404 }
      )
    }

    // Check if user has other authentication methods
    const otherPasskeysCount = await prisma.passkey.count({
      where: {
        userId: user.id,
        id: { not: passkeyId }
      }
    })

    const hasPassword = await prisma.password.findUnique({
      where: { userId: user.id }
    })

    if (otherPasskeysCount === 0 && !hasPassword) {
      return NextResponse.json(
        { error: 'Cannot delete passkey. You must have at least one authentication method.' },
        { status: 400 }
      )
    }

    // Delete passkey
    await prisma.passkey.delete({
      where: { id: passkeyId }
    })

    return NextResponse.json({
      message: 'Passkey deleted successfully'
    })

  } catch (error: any) {
    console.error('Delete passkey error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
