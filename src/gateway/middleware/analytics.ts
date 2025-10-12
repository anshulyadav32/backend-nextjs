import { NextRequest, NextResponse } from 'next/server';

export interface AnalyticsConfig {
  enabled: boolean;
  trackRequests: boolean;
  trackErrors: boolean;
  trackPerformance: boolean;
}

/**
 * Analytics middleware
 */
export function analyticsMiddleware(config: AnalyticsConfig) {
  return async (request: NextRequest): Promise<NextResponse | null> => {
    if (!config.enabled) {
      return null;
    }

    const startTime = Date.now();
    const method = request.method;
    const url = request.url;
    const userAgent = request.headers.get('user-agent') || 'unknown';
    const ip = request.headers.get('x-forwarded-for') || request.ip || 'unknown';

    // Track request
    if (config.trackRequests) {
      console.log(`[ANALYTICS] Request: ${method} ${url} - ${ip} - ${userAgent}`);
    }

    return null;
  };
}