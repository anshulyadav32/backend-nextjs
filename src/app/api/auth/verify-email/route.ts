import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { verifyEmailSchema } from '@/lib/validation'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { token } = verifyEmailSchema.parse(body)

    // Find email with verification token
    const emailRecord = await prisma.email.findUnique({
      where: { verificationToken: token },
      include: { user: true }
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

    console.error('Email verification error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
