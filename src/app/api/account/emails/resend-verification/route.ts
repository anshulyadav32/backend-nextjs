import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { sendVerificationEmail } from '@/lib/email'
import { resendVerificationSchema } from '@/lib/validation'
import { authenticateToken } from '@/middleware/auth'
import { randomBytes } from 'crypto'

export async function POST(request: NextRequest) {
  try {
    const authResult = await authenticateToken(request)
    
    if (authResult instanceof NextResponse) {
      return authResult
    }

    const { user } = authResult
    const body = await request.json()
    const { emailId } = resendVerificationSchema.parse(body)

    // Find email belonging to user
    const emailRecord = await prisma.email.findFirst({
      where: {
        id: emailId,
        userId: user.id,
        isVerified: false,
      }
    })

    if (!emailRecord) {
      return NextResponse.json(
        { error: 'Email not found or already verified' },
        { status: 400 }
      )
    }

    // Generate new verification token
    const verificationToken = randomBytes(32).toString('hex')

    // Update email with new token
    await prisma.email.update({
      where: { id: emailId },
      data: { verificationToken }
    })

    // Send verification email
    await sendVerificationEmail(emailRecord.email, verificationToken)

    return NextResponse.json({
      message: 'Verification email sent successfully'
    })

  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Resend verification error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
