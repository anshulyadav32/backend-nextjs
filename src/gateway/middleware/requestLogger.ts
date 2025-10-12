import { NextRequest, NextResponse } from 'next/server';

interface RequestLog {
  timestamp: string;
  method: string;
  url: string;
  userAgent: string;
  ip: string;
  service?: string;
  responseTime?: number;
  statusCode?: number;
  error?: string;
}

class RequestLogger {
  private logs: RequestLog[] = [];
  private readonly maxLogs: number = 1000;

  public logRequest(request: NextRequest, response?: NextResponse, responseTime?: number, error?: string) {
    const log: RequestLog = {
      timestamp: new Date().toISOString(),
      method: request.method,
      url: request.url,
      userAgent: request.headers.get('user-agent') || 'Unknown',
      ip: this.getClientIP(request),
      service: request.headers.get('X-Service-Name') || undefined,
      responseTime,
      statusCode: response?.status,
      error
    };

    this.logs.push(log);
    
    // Keep only the last maxLogs entries
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`[${log.timestamp}] ${log.method} ${log.url} - ${log.statusCode || 'ERROR'} (${responseTime}ms)`);
    }
  }

  public getLogs(limit: number = 100): RequestLog[] {
    return this.logs.slice(-limit);
  }

  public getLogsByService(service: string, limit: number = 100): RequestLog[] {
    return this.logs
      .filter(log => log.service === service)
      .slice(-limit);
  }

  public getLogsByStatus(statusCode: number, limit: number = 100): RequestLog[] {
    return this.logs
      .filter(log => log.statusCode === statusCode)
      .slice(-limit);
  }

  public getErrorLogs(limit: number = 100): RequestLog[] {
    return this.logs
      .filter(log => log.error || (log.statusCode && log.statusCode >= 400))
      .slice(-limit);
  }

  public getStats() {
    const total = this.logs.length;
    const errors = this.logs.filter(log => log.error || (log.statusCode && log.statusCode >= 400)).length;
    const byService = this.logs.reduce((acc, log) => {
      const service = log.service || 'unknown';
      acc[service] = (acc[service] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const byStatus = this.logs.reduce((acc, log) => {
      const status = log.statusCode || 'unknown';
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      total,
      errors,
      errorRate: total > 0 ? (errors / total * 100).toFixed(2) + '%' : '0%',
      byService,
      byStatus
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
}

export const requestLogger = new RequestLogger();

export function requestLoggerMiddleware(request: NextRequest) {
  const startTime = Date.now();
  
  // Log the request
  requestLogger.logRequest(request);
  
  // Return a function to log the response
  return (response: NextResponse, error?: string) => {
    const responseTime = Date.now() - startTime;
    requestLogger.logRequest(request, response, responseTime, error);
  };
}
