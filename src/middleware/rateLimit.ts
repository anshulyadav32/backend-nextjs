import { NextRequest, NextResponse } from 'next/server'

const rateLimitMap = new Map<string, { count: number; resetTime: number }>()

const WINDOW_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000') // 15 minutes
const MAX_REQUESTS = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100')

export function rateLimit(identifier: string) {
  const now = Date.now()
  const windowStart = now - WINDOW_MS

  // Clean up old entries
  for (const [key, value] of rateLimitMap.entries()) {
    if (value.resetTime < now) {
      rateLimitMap.delete(key)
    }
  }

  const current = rateLimitMap.get(identifier)
  
  if (!current) {
    rateLimitMap.set(identifier, {
      count: 1,
      resetTime: now + WINDOW_MS,
    })
    return { success: true }
  }

  if (current.count >= MAX_REQUESTS) {
    return {
      success: false,
      error: 'Too many requests',
      resetTime: current.resetTime,
    }
  }

  current.count++
  return { success: true }
}

export function createRateLimitResponse(error: string, resetTime: number) {
  return NextResponse.json(
    { error, resetTime: new Date(resetTime).toISOString() },
    { 
      status: 429,
      headers: {
        'Retry-After': Math.ceil((resetTime - Date.now()) / 1000).toString(),
      },
    }
  )
}
