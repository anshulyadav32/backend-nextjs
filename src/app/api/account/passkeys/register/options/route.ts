import { NextRequest, NextResponse } from 'next/server'
import { generatePasskeyRegistrationOptions } from '@/lib/webauthn'
import { authenticateToken } from '@/middleware/auth'

export async function POST(request: NextRequest) {
  try {
    const authResult = await authenticateToken(request)
    
    if (authResult instanceof NextResponse) {
      return authResult
    }

    const { user } = authResult

    // Get primary email
    const primaryEmail = user.emails.find((email: any) => email.isPrimary)
    if (!primaryEmail) {
      return NextResponse.json(
        { error: 'No primary email found' },
        { status: 400 }
      )
    }

    const options = await generatePasskeyRegistrationOptions(
      user.id,
      primaryEmail.email
    )

    return NextResponse.json(options)

  } catch (error: any) {
    console.error('Passkey registration options error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
