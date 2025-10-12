import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { renamePasskeySchema } from '@/lib/validation'
import { authenticateToken } from '@/middleware/auth'

export async function PUT(
  request: NextRequest,
  { params }: { params: { passkeyId: string } }
) {
  try {
    const authResult = await authenticateToken(request)
    
    if (authResult instanceof NextResponse) {
      return authResult
    }

    const { user } = authResult
    const { passkeyId } = params
    const body = await request.json()
    const { name } = renamePasskeySchema.parse(body)

    // Check if passkey belongs to user
    const passkey = await prisma.passkey.findFirst({
      where: {
        id: passkeyId,
        userId: user.id,
      }
    })

    if (!passkey) {
      return NextResponse.json(
        { error: 'Passkey not found' },
        { status: 404 }
      )
    }

    // Update passkey name
    await prisma.passkey.update({
      where: { id: passkeyId },
      data: { name }
    })

    return NextResponse.json({
      message: 'Passkey renamed successfully'
    })

  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Rename passkey error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
