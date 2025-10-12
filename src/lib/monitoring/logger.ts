import { NextRequest } from 'next/server';

export interface LogEntry {
  timestamp: string;
  level: 'debug' | 'info' | 'warn' | 'error';
  message: string;
  service: string;
  userId?: string;
  requestId?: string;
  ip?: string;
  userAgent?: string;
  endpoint?: string;
  method?: string;
  statusCode?: number;
  responseTime?: number;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
  metadata?: Record<string, any>;
}

export class StructuredLogger {
  private static instance: StructuredLogger;
  private logs: LogEntry[] = [];
  private readonly maxLogs: number = 10000;

  private constructor() {}

  public static getInstance(): StructuredLogger {
    if (!StructuredLogger.instance) {
      StructuredLogger.instance = new StructuredLogger();
    }
    return StructuredLogger.instance;
  }

  public debug(message: string, metadata?: Record<string, any>, request?: NextRequest): void {
    this.log('debug', message, metadata, request);
  }

  public info(message: string, metadata?: Record<string, any>, request?: NextRequest): void {
    this.log('info', message, metadata, request);
  }

  public warn(message: string, metadata?: Record<string, any>, request?: NextRequest): void {
    this.log('warn', message, metadata, request);
  }

  public error(message: string, error?: Error, metadata?: Record<string, any>, request?: NextRequest): void {
    this.log('error', message, {
      ...metadata,
      error: error ? {
        name: error.name,
        message: error.message,
        stack: error.stack
      } : undefined
    }, request);
  }

  public auth(message: string, userId?: string, metadata?: Record<string, any>, request?: NextRequest): void {
    this.log('info', message, {
      ...metadata,
      userId,
      category: 'authentication'
    }, request);
  }

  public security(message: string, metadata?: Record<string, any>, request?: NextRequest): void {
    this.log('warn', message, {
      ...metadata,
      category: 'security'
    }, request);
  }

  public business(message: string, metadata?: Record<string, any>, request?: NextRequest): void {
    this.log('info', message, {
      ...metadata,
      category: 'business'
    }, request);
  }

  public performance(message: string, responseTime: number, metadata?: Record<string, any>, request?: NextRequest): void {
    this.log('info', message, {
      ...metadata,
      responseTime,
      category: 'performance'
    }, request);
  }

  private log(
    level: LogEntry['level'],
    message: string,
    metadata?: Record<string, any>,
    request?: NextRequest
  ): void {
    const logEntry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      service: 'api-gateway',
      ...this.extractRequestInfo(request),
      ...metadata
    };

    this.logs.push(logEntry);

    // Keep only the last maxLogs entries
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }

    // Output to console in development
    if (process.env.NODE_ENV === 'development') {
      console.log(JSON.stringify(logEntry, null, 2));
    }

    // In production, you would send to external logging service
    if (process.env.NODE_ENV === 'production') {
      this.sendToExternalService(logEntry);
    }
  }

  private extractRequestInfo(request?: NextRequest): Partial<LogEntry> {
    if (!request) return {};

    const { pathname, method } = new URL(request.url);
    const userId = request.headers.get('X-User-ID');
    const requestId = request.headers.get('X-Request-ID');

    return {
      userId: userId || undefined,
      requestId: requestId || undefined,
      ip: this.getClientIP(request),
      userAgent: request.headers.get('user-agent') || undefined,
      endpoint: pathname,
      method
    };
  }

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

  private sendToExternalService(logEntry: LogEntry): void {
    // In production, send to external logging service like:
    // - CloudWatch
    // - Datadog
    // - LogRocket
    // - Elasticsearch
    
    // For now, we'll just store in memory
    // In a real implementation, you would use the appropriate service
  }

  public getLogs(limit: number = 100): LogEntry[] {
    return this.logs.slice(-limit);
  }

  public getLogsByLevel(level: LogEntry['level'], limit: number = 100): LogEntry[] {
    return this.logs
      .filter(log => log.level === level)
      .slice(-limit);
  }

  public getLogsByService(service: string, limit: number = 100): LogEntry[] {
    return this.logs
      .filter(log => log.service === service)
      .slice(-limit);
  }

  public getLogsByUser(userId: string, limit: number = 100): LogEntry[] {
    return this.logs
      .filter(log => log.userId === userId)
      .slice(-limit);
  }

  public getErrorLogs(limit: number = 100): LogEntry[] {
    return this.logs
      .filter(log => log.level === 'error')
      .slice(-limit);
  }

  public getSecurityLogs(limit: number = 100): LogEntry[] {
    return this.logs
      .filter(log => log.message.includes('security') || log.message.includes('auth'))
      .slice(-limit);
  }

  public getStats(): {
    total: number;
    byLevel: Record<string, number>;
    byService: Record<string, number>;
    errorRate: number;
    averageResponseTime: number;
  } {
    const total = this.logs.length;
    const byLevel = this.logs.reduce((acc, log) => {
      acc[log.level] = (acc[log.level] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const byService = this.logs.reduce((acc, log) => {
      acc[log.service] = (acc[log.service] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const errorCount = this.logs.filter(log => log.level === 'error').length;
    const errorRate = total > 0 ? (errorCount / total) * 100 : 0;

    const responseTimes = this.logs
      .filter(log => log.responseTime)
      .map(log => log.responseTime!);
    const averageResponseTime = responseTimes.length > 0 
      ? responseTimes.reduce((sum, time) => sum + time, 0) / responseTimes.length 
      : 0;

    return {
      total,
      byLevel,
      byService,
      errorRate,
      averageResponseTime
    };
  }

  public clearLogs(): void {
    this.logs = [];
  }
}

export const logger = StructuredLogger.getInstance();
