import { NextRequest, NextResponse } from 'next/server';

export interface RequestLoggerConfig {
  enabled: boolean;
  level: string;
  maxLogs: number;
}

/**
 * Request logger middleware
 */
export function requestLoggerMiddleware(config: RequestLoggerConfig) {
  return async (request: NextRequest): Promise<NextResponse | null> => {
    if (!config.enabled) {
      return null;
    }

    const startTime = Date.now();
    const method = request.method;
    const url = request.url;
    const userAgent = request.headers.get('user-agent') || 'unknown';
    const ip = request.headers.get('x-forwarded-for') || request.ip || 'unknown';

    console.log(`[${new Date().toISOString()}] ${method} ${url} - ${ip} - ${userAgent}`);

    return null;
  };
}