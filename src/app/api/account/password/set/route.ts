import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { hashPassword, validatePasswordStrength } from '@/lib/password'
import { setPasswordSchema } from '@/lib/validation'
import { authenticateToken } from '@/middleware/auth'

export async function POST(request: NextRequest) {
  try {
    const authResult = await authenticateToken(request)
    
    if (authResult instanceof NextResponse) {
      return authResult
    }

    const { user } = authResult
    const body = await request.json()
    const { password } = setPasswordSchema.parse(body)

    // Validate password strength
    const passwordValidation = validatePasswordStrength(password)
    if (!passwordValidation.isValid) {
      return NextResponse.json(
        { error: passwordValidation.message },
        { status: 400 }
      )
    }

    // Check if user already has a password
    const existingPassword = await prisma.password.findUnique({
      where: { userId: user.id }
    })

    if (existingPassword) {
      return NextResponse.json(
        { error: 'Password already set' },
        { status: 400 }
      )
    }

    // Hash password
    const passwordHash = await hashPassword(password)

    // Create password
    await prisma.password.create({
      data: {
        userId: user.id,
        passwordHash,
      }
    })

    return NextResponse.json({
      message: 'Password set successfully'
    })

  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Set password error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
