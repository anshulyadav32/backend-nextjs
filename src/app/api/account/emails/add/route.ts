import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { sendVerificationEmail } from '@/lib/email'
import { addEmailSchema } from '@/lib/validation'
import { authenticateToken } from '@/middleware/auth'
import { randomBytes } from 'crypto'

export async function POST(request: NextRequest) {
  try {
    const authResult = await authenticateToken(request)
    
    if (authResult instanceof NextResponse) {
      return authResult
    }

    const { user } = authResult
    const body = await request.json()
    const { email } = addEmailSchema.parse(body)

    // Check if email already exists
    const existingEmail = await prisma.email.findUnique({
      where: { email }
    })

    if (existingEmail) {
      return NextResponse.json(
        { error: 'Email already exists' },
        { status: 400 }
      )
    }

    // Generate verification token
    const verificationToken = randomBytes(32).toString('hex')

    // Add email to user
    const emailRecord = await prisma.email.create({
      data: {
        userId: user.id,
        email,
        verificationToken,
      }
    })

    // Send verification email
    await sendVerificationEmail(email, verificationToken)

    return NextResponse.json({
      message: 'Email added successfully. Please check your email to verify.',
      email: {
        id: emailRecord.id,
        email: emailRecord.email,
        isVerified: emailRecord.isVerified,
        isPrimary: emailRecord.isPrimary,
      }
    })

  } catch (error: any) {
    if (error.name === 'ZodError') {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Add email error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
