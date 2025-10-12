import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { authenticateToken } from '@/middleware/auth'

export async function DELETE(
  request: NextRequest,
  { params }: { params: { emailId: string } }
) {
  try {
    const authResult = await authenticateToken(request)
    
    if (authResult instanceof NextResponse) {
      return authResult
    }

    const { user } = authResult
    const { emailId } = params

    // Find email belonging to user
    const emailRecord = await prisma.email.findFirst({
      where: {
        id: emailId,
        userId: user.id,
      }
    })

    if (!emailRecord) {
      return NextResponse.json(
        { error: 'Email not found' },
        { status: 404 }
      )
    }

    // Check if it's the primary email
    if (emailRecord.isPrimary) {
      return NextResponse.json(
        { error: 'Cannot delete primary email' },
        { status: 400 }
      )
    }

    // Check if user has other verified emails or passkeys
    const verifiedEmailsCount = await prisma.email.count({
      where: {
        userId: user.id,
        isVerified: true,
        id: { not: emailId }
      }
    })

    const passkeysCount = await prisma.passkey.count({
      where: { userId: user.id }
    })

    if (verifiedEmailsCount === 0 && passkeysCount === 0) {
      return NextResponse.json(
        { error: 'Cannot delete email. You must have at least one verified email or passkey.' },
        { status: 400 }
      )
    }

    // Delete email
    await prisma.email.delete({
      where: { id: emailId }
    })

    return NextResponse.json({
      message: 'Email deleted successfully'
    })

  } catch (error: any) {
    console.error('Delete email error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
