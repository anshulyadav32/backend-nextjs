import { NextRequest, NextResponse } from 'next/server'
import { generatePasskeyAuthOptions } from '@/lib/webauthn'
import { loginPasskeyOptionsSchema } from '@/lib/validation'
import { rateLimit, createRateLimitResponse } from '@/middleware/rateLimit'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email } = loginPasskeyOptionsSchema.parse(body)

    // Rate limiting
    const rateLimitResult = rateLimit(`passkey-auth:${request.ip || 'unknown'}`)
    if (!rateLimitResult.success) {
      return createRateLimitResponse(
        rateLimitResult.error!,
        rateLimitResult.resetTime!
      )
    }

    const options = await generatePasskeyAuthOptions(email)

    return NextResponse.json(options)

  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Passkey auth options error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
