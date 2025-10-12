import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { verifyPassword } from '@/lib/password'
import { generateAccessToken, generateRefreshToken } from '@/lib/jwt'
import { loginPasswordSchema } from '@/lib/validation'
import { rateLimit, createRateLimitResponse } from '@/middleware/rateLimit'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password } = loginPasswordSchema.parse(body)

    // Rate limiting
    const rateLimitResult = rateLimit(`login:${request.ip || 'unknown'}`)
    if (!rateLimitResult.success) {
      return createRateLimitResponse(
        rateLimitResult.error!,
        rateLimitResult.resetTime!
      )
    }

    // Find user by email
    const emailRecord = await prisma.email.findUnique({
      where: { email },
      include: {
        user: {
          include: {
            passwords: true,
            emails: true,
          }
        }
      }
    })

    if (!emailRecord || !emailRecord.user.passwords) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      )
    }

    // Verify password
    const isValidPassword = await verifyPassword(
      password,
      emailRecord.user.passwords.passwordHash
    )

    if (!isValidPassword) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      )
    }

    // Check if email is verified
    if (!emailRecord.isVerified) {
      return NextResponse.json(
        { error: 'Please verify your email before logging in' },
        { status: 401 }
      )
    }

    // Generate tokens
    const accessToken = generateAccessToken({
      userId: emailRecord.user.id,
      email: emailRecord.email,
    })

    const refreshToken = generateRefreshToken({
      userId: emailRecord.user.id,
      email: emailRecord.email,
    })

    // Store refresh token
    await prisma.refreshToken.create({
      data: {
        userId: emailRecord.user.id,
        token: refreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      }
    })

    return NextResponse.json({
      accessToken,
      refreshToken,
      user: {
        id: emailRecord.user.id,
        primaryEmail: emailRecord.user.primaryEmail,
        firstName: emailRecord.user.firstName,
        lastName: emailRecord.user.lastName,
        emails: emailRecord.user.emails.map(email => ({
          id: email.id,
          email: email.email,
          isVerified: email.isVerified,
          isPrimary: email.isPrimary,
        })),
      }
    })

  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Login error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
