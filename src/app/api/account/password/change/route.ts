import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { hashPassword, verifyPassword, validatePasswordStrength } from '@/lib/password'
import { changePasswordSchema } from '@/lib/validation'
import { authenticateToken } from '@/middleware/auth'

export async function PUT(request: NextRequest) {
  try {
    const authResult = await authenticateToken(request)
    
    if (authResult instanceof NextResponse) {
      return authResult
    }

    const { user } = authResult
    const body = await request.json()
    const { currentPassword, newPassword } = changePasswordSchema.parse(body)

    // Validate new password strength
    const passwordValidation = validatePasswordStrength(newPassword)
    if (!passwordValidation.isValid) {
      return NextResponse.json(
        { error: passwordValidation.message },
        { status: 400 }
      )
    }

    // Get current password
    const passwordRecord = await prisma.password.findUnique({
      where: { userId: user.id }
    })

    if (!passwordRecord) {
      return NextResponse.json(
        { error: 'No password set' },
        { status: 400 }
      )
    }

    // Verify current password
    const isValidPassword = await verifyPassword(
      currentPassword,
      passwordRecord.passwordHash
    )

    if (!isValidPassword) {
      return NextResponse.json(
        { error: 'Current password is incorrect' },
        { status: 401 }
      )
    }

    // Hash new password
    const passwordHash = await hashPassword(newPassword)

    // Update password
    await prisma.password.update({
      where: { userId: user.id },
      data: { passwordHash }
    })

    return NextResponse.json({
      message: 'Password changed successfully'
    })

  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Change password error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
