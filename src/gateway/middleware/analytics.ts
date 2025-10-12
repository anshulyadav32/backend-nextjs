import { NextRequest, NextResponse } from 'next/server';
import { prisma as db } from '../../lib/db';

export interface AnalyticsEvent {
  id: string;
  timestamp: Date;
  userId?: string;
  sessionId?: string;
  event: string;
  properties: Record<string, any>;
  ipAddress: string;
  userAgent: string;
  endpoint: string;
  method: string;
  statusCode: number;
  responseTime: number;
  error?: string;
}

export class AnalyticsMiddleware {
  private static instance: AnalyticsMiddleware;
  private events: AnalyticsEvent[] = [];
  private readonly batchSize = 100;
  private readonly flushInterval = 30000; // 30 seconds

  private constructor() {
    // Start batch processing
    setInterval(() => {
      this.flushEvents();
    }, this.flushInterval);
  }

  public static getInstance(): AnalyticsMiddleware {
    if (!AnalyticsMiddleware.instance) {
      AnalyticsMiddleware.instance = new AnalyticsMiddleware();
    }
    return AnalyticsMiddleware.instance;
  }

  // Track API request
  public async trackRequest(
    request: NextRequest,
    response: NextResponse,
    responseTime: number,
    error?: string
  ): Promise<void> {
    const { pathname, searchParams } = new URL(request.url);
    const userId = request.headers.get('X-User-ID');
    const sessionId = request.headers.get('X-Session-ID');
    
    const event: AnalyticsEvent = {
      id: crypto.randomUUID(),
      timestamp: new Date(),
      userId: userId || undefined,
      sessionId: sessionId || undefined,
      event: this.getEventName(request, response),
      properties: {
        endpoint: pathname,
        method: request.method,
        query: Object.fromEntries(searchParams),
        statusCode: response.status,
        responseTime,
        error: error || undefined
      },
      ipAddress: this.getClientIP(request),
      userAgent: request.headers.get('user-agent') || 'Unknown',
      endpoint: pathname,
      method: request.method,
      statusCode: response.status,
      responseTime,
      error
    };

    this.events.push(event);

    // Flush if batch size reached
    if (this.events.length >= this.batchSize) {
      await this.flushEvents();
    }
  }

  // Track custom event
  public async trackEvent(
    event: string,
    properties: Record<string, any>,
    userId?: string,
    request?: NextRequest
  ): Promise<void> {
    const analyticsEvent: AnalyticsEvent = {
      id: crypto.randomUUID(),
      timestamp: new Date(),
      userId,
      event,
      properties,
      ipAddress: request ? this.getClientIP(request) : 'unknown',
      userAgent: request?.headers.get('user-agent') || 'Unknown',
      endpoint: request ? new URL(request.url).pathname : 'unknown',
      method: request?.method || 'unknown',
      statusCode: 200,
      responseTime: 0
    };

    this.events.push(analyticsEvent);
  }

  // Track authentication events
  public async trackAuthEvent(
    event: 'login' | 'logout' | 'register' | 'password_reset' | '2fa_enabled' | '2fa_disabled',
    userId?: string,
    success: boolean = true,
    request?: NextRequest
  ): Promise<void> {
    await this.trackEvent(`auth.${event}`, {
      success,
      timestamp: new Date().toISOString()
    }, userId, request);
  }

  // Track security events
  public async trackSecurityEvent(
    event: 'rate_limit_exceeded' | 'invalid_token' | 'suspicious_activity' | 'brute_force_attempt',
    properties: Record<string, any>,
    request?: NextRequest
  ): Promise<void> {
    await this.trackEvent(`security.${event}`, {
      ...properties,
      timestamp: new Date().toISOString(),
      severity: this.getSecuritySeverity(event)
    }, undefined, request);
  }

  // Track business events
  public async trackBusinessEvent(
    event: string,
    properties: Record<string, any>,
    userId?: string,
    request?: NextRequest
  ): Promise<void> {
    await this.trackEvent(`business.${event}`, {
      ...properties,
      timestamp: new Date().toISOString()
    }, userId, request);
  }

  // Get analytics data
  public async getAnalytics(
    startDate: Date,
    endDate: Date,
    filters?: {
      userId?: string;
      event?: string;
      endpoint?: string;
    }
  ): Promise<{
    totalEvents: number;
    uniqueUsers: number;
    topEvents: Array<{ event: string; count: number }>;
    topEndpoints: Array<{ endpoint: string; count: number }>;
    errorRate: number;
    averageResponseTime: number;
  }> {
    try {
      // This would typically query a time-series database like InfluxDB
      // For now, we'll return mock data
      return {
        totalEvents: 0,
        uniqueUsers: 0,
        topEvents: [],
        topEndpoints: [],
        errorRate: 0,
        averageResponseTime: 0
      };
    } catch (error) {
      console.error('Analytics query error:', error);
      throw error;
    }
  }

  // Get real-time metrics
  public getRealTimeMetrics(): {
    eventsPerSecond: number;
    activeUsers: number;
    errorRate: number;
    averageResponseTime: number;
  } {
    const now = Date.now();
    const lastMinute = this.events.filter(
      event => now - event.timestamp.getTime() < 60000
    );

    const eventsPerSecond = lastMinute.length / 60;
    const activeUsers = new Set(lastMinute.map(e => e.userId).filter(Boolean)).size;
    const errorRate = lastMinute.filter(e => e.statusCode >= 400).length / lastMinute.length;
    const averageResponseTime = lastMinute.reduce((sum, e) => sum + e.responseTime, 0) / lastMinute.length;

    return {
      eventsPerSecond,
      activeUsers,
      errorRate: isNaN(errorRate) ? 0 : errorRate,
      averageResponseTime: isNaN(averageResponseTime) ? 0 : averageResponseTime
    };
  }

  // Flush events to database
  private async flushEvents(): Promise<void> {
    if (this.events.length === 0) return;

    const eventsToFlush = [...this.events];
    this.events = [];

    try {
      // In a real implementation, you would batch insert into a time-series database
      // For now, we'll just log them
      console.log(`Flushing ${eventsToFlush.length} analytics events`);
      
      // Store in database for audit purposes
      await db.auditLog.createMany({
        data: eventsToFlush.map(event => ({
          userId: event.userId,
          action: event.event,
          resource: 'analytics',
          details: event.properties,
          ipAddress: event.ipAddress,
          userAgent: event.userAgent
        }))
      });
    } catch (error) {
      console.error('Analytics flush error:', error);
      // Re-add events to queue for retry
      this.events.unshift(...eventsToFlush);
    }
  }

  // Get event name from request/response
  private getEventName(request: NextRequest, response: NextResponse): string {
    const pathname = new URL(request.url).pathname;
    const method = request.method;
    const status = response.status;

    if (pathname.startsWith('/api/auth/')) {
      return `auth.${method.toLowerCase()}`;
    }
    
    if (pathname.startsWith('/api/account/')) {
      return `account.${method.toLowerCase()}`;
    }
    
    if (pathname.startsWith('/api/gateway/')) {
      return `gateway.${method.toLowerCase()}`;
    }

    return `api.${method.toLowerCase()}`;
  }

  // Get client IP address
  private getClientIP(request: NextRequest): string {
    const forwarded = request.headers.get('x-forwarded-for');
    const realIP = request.headers.get('x-real-ip');
    const cfConnectingIP = request.headers.get('cf-connecting-ip');
    
    if (forwarded) {
      return forwarded.split(',')[0].trim();
    }
    
    if (realIP) {
      return realIP;
    }
    
    if (cfConnectingIP) {
      return cfConnectingIP;
    }
    
    return 'unknown';
  }

  // Get security severity level
  private getSecuritySeverity(event: string): 'low' | 'medium' | 'high' | 'critical' {
    switch (event) {
      case 'rate_limit_exceeded':
        return 'medium';
      case 'invalid_token':
        return 'high';
      case 'suspicious_activity':
        return 'high';
      case 'brute_force_attempt':
        return 'critical';
      default:
        return 'low';
    }
  }
}

export const analyticsMiddleware = AnalyticsMiddleware.getInstance();
