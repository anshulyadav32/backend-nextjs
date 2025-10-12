import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { verifyRefreshToken, generateAccessToken } from '@/lib/jwt'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { refreshToken } = body

    if (!refreshToken) {
      return NextResponse.json(
        { error: 'Refresh token required' },
        { status: 400 }
      )
    }

    // Verify refresh token
    const payload = verifyRefreshToken(refreshToken)
    if (!payload) {
      return NextResponse.json(
        { error: 'Invalid or expired refresh token' },
        { status: 401 }
      )
    }

    // Check if refresh token exists in database
    const storedToken = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: {
        user: {
          include: {
            emails: true
          }
        }
      }
    })

    if (!storedToken || storedToken.expiresAt < new Date()) {
      // Clean up expired token
      await prisma.refreshToken.deleteMany({
        where: { token: refreshToken }
      })

      return NextResponse.json(
        { error: 'Invalid or expired refresh token' },
        { status: 401 }
      )
    }

    // Get primary email
    const primaryEmail = storedToken.user.emails.find(email => email.isPrimary)
    if (!primaryEmail) {
      return NextResponse.json(
        { error: 'No primary email found' },
        { status: 400 }
      )
    }

    // Generate new access token
    const accessToken = generateAccessToken({
      userId: storedToken.user.id,
      email: primaryEmail.email,
    })

    return NextResponse.json({
      accessToken,
      user: {
        id: storedToken.user.id,
        primaryEmail: storedToken.user.primaryEmail,
        firstName: storedToken.user.firstName,
        lastName: storedToken.user.lastName,
        emails: storedToken.user.emails.map(email => ({
          id: email.id,
          email: email.email,
          isVerified: email.isVerified,
          isPrimary: email.isPrimary,
        })),
      }
    })

  } catch (error: any) {
    console.error('Token refresh error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
