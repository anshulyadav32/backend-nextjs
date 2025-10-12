import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // Test database connection without Prisma
    const dbUrl = process.env.DATABASE_URL;
    const redisUrl = process.env.REDIS_URL;
    
    return NextResponse.json({
      message: 'Database connection test',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      database: {
        url: dbUrl ? 'Set' : 'Not set',
        type: 'PostgreSQL'
      },
      redis: {
        url: redisUrl ? 'Set' : 'Not set',
        type: 'Redis'
      },
      status: 'Database configuration loaded'
    });
  } catch (error) {
    console.error('Database test error:', error);
    return NextResponse.json(
      { 
        error: 'Database test failed',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
