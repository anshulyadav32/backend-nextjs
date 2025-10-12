import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { hashPassword, validatePasswordStrength } from '@/lib/password'
import { sendVerificationEmail } from '@/lib/email'
import { registerSchema } from '@/lib/validation'
import { rateLimit, createRateLimitResponse } from '@/middleware/rateLimit'
import { randomBytes } from 'crypto'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, firstName, lastName } = registerSchema.parse(body)

    // Rate limiting
    const rateLimitResult = rateLimit(`register:${request.ip || 'unknown'}`)
    if (!rateLimitResult.success) {
      return createRateLimitResponse(
        rateLimitResult.error!,
        rateLimitResult.resetTime!
      )
    }

    // Validate password strength
    const passwordValidation = validatePasswordStrength(password)
    if (!passwordValidation.isValid) {
      return NextResponse.json(
        { error: passwordValidation.message },
        { status: 400 }
      )
    }

    // Check if email already exists
    const existingEmail = await prisma.email.findUnique({
      where: { email }
    })

    if (existingEmail) {
      return NextResponse.json(
        { error: 'Email already registered' },
        { status: 400 }
      )
    }

    // Hash password
    const passwordHash = await hashPassword(password)

    // Generate verification token
    const verificationToken = randomBytes(32).toString('hex')

    // Create user and email in transaction
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          primaryEmail: email,
          firstName,
          lastName,
        }
      })

      const emailRecord = await tx.email.create({
        data: {
          userId: user.id,
          email,
          isPrimary: true,
          verificationToken,
        }
      })

      const passwordRecord = await tx.password.create({
        data: {
          userId: user.id,
          passwordHash,
        }
      })

      return { user, emailRecord, passwordRecord }
    })

    // Send verification email
    await sendVerificationEmail(email, verificationToken)

    return NextResponse.json({
      message: 'Registration successful. Please check your email to verify your account.',
      userId: result.user.id,
    })

  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Registration error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
