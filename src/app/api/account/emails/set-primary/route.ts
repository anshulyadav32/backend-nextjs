import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { setPrimaryEmailSchema } from '@/lib/validation'
import { authenticateToken } from '@/middleware/auth'

export async function PUT(request: NextRequest) {
  try {
    const authResult = await authenticateToken(request)
    
    if (authResult instanceof NextResponse) {
      return authResult
    }

    const { user } = authResult
    const body = await request.json()
    const { emailId } = setPrimaryEmailSchema.parse(body)

    // Check if email belongs to user and is verified
    const emailRecord = await prisma.email.findFirst({
      where: {
        id: emailId,
        userId: user.id,
        isVerified: true,
      }
    })

    if (!emailRecord) {
      return NextResponse.json(
        { error: 'Email not found or not verified' },
        { status: 400 }
      )
    }

    // Update primary email in transaction
    await prisma.$transaction(async (tx) => {
      // Remove primary flag from all emails
      await tx.email.updateMany({
        where: { userId: user.id },
        data: { isPrimary: false }
      })

      // Set new primary email
      await tx.email.update({
        where: { id: emailId },
        data: { isPrimary: true }
      })

      // Update user's primary email
      await tx.user.update({
        where: { id: user.id },
        data: { primaryEmail: emailRecord.email }
      })
    })

    return NextResponse.json({
      message: 'Primary email updated successfully'
    })

  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Set primary email error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
