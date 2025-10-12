import { NextRequest, NextResponse } from 'next/server'
import { verifyPasskeyRegistration } from '@/lib/webauthn'
import { registerPasskeySchema } from '@/lib/validation'
import { authenticateToken } from '@/middleware/auth'
import { prisma } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const authResult = await authenticateToken(request)
    
    if (authResult instanceof NextResponse) {
      return authResult
    }

    const { user } = authResult
    const body = await request.json()
    const { response, challenge, name } = registerPasskeySchema.parse(body)

    if (!response || !challenge) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    const verification = await verifyPasskeyRegistration(
      user.id,
      response,
      challenge
    )

    if (!verification.verified) {
      return NextResponse.json(
        { error: 'Passkey registration failed' },
        { status: 400 }
      )
    }

    // Update passkey name if provided
    if (name) {
      // Find the most recently created passkey for this user
      const latestPasskey = await prisma.passkey.findFirst({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' }
      })

      if (latestPasskey) {
        await prisma.passkey.update({
          where: { id: latestPasskey.id },
          data: { name }
        })
      }
    }

    return NextResponse.json({
      message: 'Passkey registered successfully'
    })

  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Passkey registration error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
