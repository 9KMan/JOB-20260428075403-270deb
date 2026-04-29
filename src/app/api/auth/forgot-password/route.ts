import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json()

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      )
    }

    // Check if user exists
    const user = await db.user.findUnique({
      where: { email },
    })

    // Always return success for security
    // In production, you would send an actual email here
    if (!user) {
      return NextResponse.json({
        message: 'If an account exists, a reset email has been sent',
      })
    }

    // In production: Generate reset token, store it, and send email
    // For now, just log
    console.log(`Password reset requested for ${email}`)

    return NextResponse.json({
      message: 'If an account exists, a reset email has been sent',
    })
  } catch (error) {
    console.error('Forgot password error:', error)
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500 }
    )
  }
}
