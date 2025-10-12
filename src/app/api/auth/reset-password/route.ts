import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { hashPassword, validatePasswordStrength } from '@/lib/password'
import { resetPasswordSchema } from '@/lib/validation'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { token, password } = resetPasswordSchema.parse(body)

    // Validate password strength
    const passwordValidation = validatePasswordStrength(password)
    if (!passwordValidation.isValid) {
      return NextResponse.json(
        { error: passwordValidation.message },
        { status: 400 }
      )
    }

    // Find valid reset token
    const resetRecord = await prisma.passwordReset.findUnique({
      where: { resetToken: token },
      include: {
        email: {
          include: { user: true }
        }
      }
    })

    if (!resetRecord || resetRecord.expiresAt < new Date()) {
      return NextResponse.json(
        { error: 'Invalid or expired reset token' },
        { status: 400 }
      )
    }

    // Hash new password
    const passwordHash = await hashPassword(password)

    // Update password in transaction
    await prisma.$transaction(async (tx) => {
      // Update or create password
      await tx.password.upsert({
        where: { userId: resetRecord.email.userId },
        update: { passwordHash },
        create: {
          userId: resetRecord.email.userId,
          passwordHash,
        }
      })

      // Delete all reset tokens for this email
      await tx.passwordReset.deleteMany({
        where: { emailId: resetRecord.emailId }
      })
    })

    return NextResponse.json({
      message: 'Password reset successfully'
    })

  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Reset password error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
