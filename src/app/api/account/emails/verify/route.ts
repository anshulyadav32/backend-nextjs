import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { verifyEmailSchema } from '@/lib/validation'
import { authenticateToken } from '@/middleware/auth'

export async function POST(request: NextRequest) {
  try {
    const authResult = await authenticateToken(request)
    
    if (authResult instanceof NextResponse) {
      return authResult
    }

    const { user } = authResult
    const body = await request.json()
    const { token } = verifyEmailSchema.parse(body)

    // Find email with verification token belonging to user
    const emailRecord = await prisma.email.findFirst({
      where: {
        verificationToken: token,
        userId: user.id,
      }
    })

    if (!emailRecord) {
      return NextResponse.json(
        { error: 'Invalid or expired verification token' },
        { status: 400 }
      )
    }

    // Update email as verified and clear token
    await prisma.email.update({
      where: { id: emailRecord.id },
      data: {
        isVerified: true,
        verificationToken: null,
      }
    })

    return NextResponse.json({
      message: 'Email verified successfully'
    })

  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Verify email error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
