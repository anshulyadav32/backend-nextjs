import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { sendPasswordResetEmail } from '@/lib/email'
import { forgotPasswordSchema } from '@/lib/validation'
import { rateLimit, createRateLimitResponse } from '@/middleware/rateLimit'
import { randomBytes } from 'crypto'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email } = forgotPasswordSchema.parse(body)

    // Rate limiting
    const rateLimitResult = rateLimit(`forgot-password:${request.ip || 'unknown'}`)
    if (!rateLimitResult.success) {
      return createRateLimitResponse(
        rateLimitResult.error!,
        rateLimitResult.resetTime!
      )
    }

    // Find email record
    const emailRecord = await prisma.email.findUnique({
      where: { email },
      include: { user: true }
    })

    if (!emailRecord) {
      // Don't reveal if email exists or not
      return NextResponse.json({
        message: 'If the email exists, a password reset link has been sent.'
      })
    }

    // Generate reset token
    const resetToken = randomBytes(32).toString('hex')
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000) // 1 hour

    // Store reset token
    await prisma.passwordReset.create({
      data: {
        emailId: emailRecord.id,
        resetToken,
        expiresAt,
      }
    })

    // Send reset email
    await sendPasswordResetEmail(email, resetToken)

    return NextResponse.json({
      message: 'If the email exists, a password reset link has been sent.'
    })

  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Forgot password error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
