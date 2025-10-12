import { NextRequest, NextResponse } from 'next/server'
import { verifyAccessToken } from '@/lib/jwt'
import { prisma } from '@/lib/db'

export async function authenticateToken(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const token = authHeader && authHeader.split(' ')[1]

  if (!token) {
    return NextResponse.json(
      { error: 'Access token required' },
      { status: 401 }
    )
  }

  const payload = verifyAccessToken(token)
  if (!payload) {
    return NextResponse.json(
      { error: 'Invalid or expired token' },
      { status: 401 }
    )
  }

  // Verify user still exists
  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    include: {
      emails: true,
      passwords: true,
      passkeys: true,
    }
  })

  if (!user) {
    return NextResponse.json(
      { error: 'User not found' },
      { status: 401 }
    )
  }

  return { user, payload }
}

export function createAuthResponse(user: any, payload: any) {
  return {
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
      hasPassword: !!user.passwords,
      passkeys: user.passkeys.map((passkey: any) => ({
        id: passkey.id,
        name: passkey.name,
        createdAt: passkey.createdAt,
        lastUsed: passkey.lastUsed,
      })),
    },
    token: payload,
  }
}
