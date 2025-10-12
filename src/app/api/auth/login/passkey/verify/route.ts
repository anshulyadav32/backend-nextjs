import { NextRequest, NextResponse } from 'next/server'
import { verifyPasskeyAuthentication } from '@/lib/webauthn'
import { generateAccessToken, generateRefreshToken } from '@/lib/jwt'
import { prisma } from '@/lib/db'
import { rateLimit, createRateLimitResponse } from '@/middleware/rateLimit'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { response, challenge } = body

    if (!response || !challenge) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Rate limiting
    const rateLimitResult = rateLimit(`passkey-verify:${request.ip || 'unknown'}`)
    if (!rateLimitResult.success) {
      return createRateLimitResponse(
        rateLimitResult.error!,
        rateLimitResult.resetTime!
      )
    }

    const { verification, user } = await verifyPasskeyAuthentication(response, challenge)

    if (!verification.verified) {
      return NextResponse.json(
        { error: 'Passkey verification failed' },
        { status: 401 }
      )
    }

    // Get primary email
    const primaryEmail = user.emails.find((email: any) => email.isPrimary)

    if (!primaryEmail) {
      return NextResponse.json(
        { error: 'No primary email found' },
        { status: 400 }
      )
    }

    // Generate tokens
    const accessToken = generateAccessToken({
      userId: user.id,
      email: primaryEmail.email,
    })

    const refreshToken = generateRefreshToken({
      userId: user.id,
      email: primaryEmail.email,
    })

    // Store refresh token
    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        token: refreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      }
    })

    return NextResponse.json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        primaryEmail: user.primaryEmail,
        firstName: user.firstName,
        lastName: user.lastName,
        emails: user.emails.map((email: any) => ({
          id: email.id,
          email: email.email,
          isVerified: email.isVerified,
          isPrimary: email.isPrimary,
        })),
      }
    })

  } catch (error: any) {
    console.error('Passkey verification error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
