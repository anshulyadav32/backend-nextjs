import { NextRequest, NextResponse } from 'next/server';
import { gatewayConfig } from './config';
import { corsMiddleware } from './middleware/cors';
import { rateLimitMiddleware } from './middleware/rateLimiter';
import { securityMiddleware } from './middleware/security';
import { loadBalancerMiddleware } from './middleware/loadBalancer';
import { circuitBreakerMiddleware } from './middleware/circuitBreaker';
import { requestLoggerMiddleware } from './middleware/requestLogger';
import { authRouteHandler } from './routes/auth';
import { accountRouteHandler } from './routes/account';
import { emailRouteHandler } from './routes/email';
import { healthRouteHandler } from './routes/health';

export class APIGateway {
  private static instance: APIGateway;
  private isInitialized: boolean = false;

  private constructor() {}

  public static getInstance(): APIGateway {
    if (!APIGateway.instance) {
      APIGateway.instance = new APIGateway();
    }
    return APIGateway.instance;
  }

  public async initialize() {
    if (this.isInitialized) return;

    console.log('🚀 Initializing API Gateway...');
    console.log(`📍 Gateway running on ${gatewayConfig.host}:${gatewayConfig.port}`);
    console.log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
    
    this.isInitialized = true;
    console.log('✅ API Gateway initialized successfully');
  }

  public async handleRequest(request: NextRequest): Promise<NextResponse> {
    const startTime = Date.now();
    let logResponse: ((response: NextResponse, error?: string) => void) | undefined;

    try {
      // Initialize gateway if not already done
      if (!this.isInitialized) {
        await this.initialize();
      }

      // Apply middleware chain
      const middlewareResponse = await this.applyMiddleware(request);
      if (middlewareResponse) {
        return middlewareResponse;
      }

      // Set up request logging
      logResponse = requestLoggerMiddleware(request);

      // Route to appropriate handler
      const response = await this.routeRequest(request);
      
      // Log successful response
      if (logResponse) {
        logResponse(response);
      }

      return response;

    } catch (error) {
      console.error('Gateway error:', error);
      
      // Log error response
      if (logResponse) {
        const errorResponse = new NextResponse(
          JSON.stringify({
            error: 'Internal Server Error',
            message: 'An unexpected error occurred in the API Gateway',
            timestamp: new Date().toISOString()
          }),
          {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
          }
        );
        logResponse(errorResponse, error instanceof Error ? error.message : 'Unknown error');
        return errorResponse;
      }

      return new NextResponse(
        JSON.stringify({
          error: 'Internal Server Error',
          message: 'An unexpected error occurred in the API Gateway'
        }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }
  }

  private async applyMiddleware(request: NextRequest): Promise<NextResponse | null> {
    // CORS middleware
    const corsResponse = corsMiddleware(request);
    if (corsResponse) return corsResponse;

    // Security middleware
    const securityResponse = securityMiddleware(request);
    if (securityResponse) return securityResponse;

    // Rate limiting middleware
    const rateLimitResponse = await rateLimitMiddleware(request);
    if (rateLimitResponse) return rateLimitResponse;

    // Load balancer middleware
    const loadBalancerResponse = loadBalancerMiddleware(request);
    if (loadBalancerResponse) return loadBalancerResponse;

    // Circuit breaker middleware
    const circuitBreakerResponse = circuitBreakerMiddleware(request);
    if (circuitBreakerResponse) return circuitBreakerResponse;

    return null;
  }

  private async routeRequest(request: NextRequest): Promise<NextResponse> {
    const { pathname } = new URL(request.url);

    // Health check endpoint
    if (pathname === '/api/health' || pathname === '/health') {
      return healthRouteHandler(request);
    }

    // Authentication routes
    if (pathname.startsWith('/api/auth/')) {
      return authRouteHandler(request);
    }

    // Account routes
    if (pathname.startsWith('/api/account/')) {
      return accountRouteHandler(request);
    }

    // Email routes
    if (pathname.startsWith('/api/email/')) {
      return emailRouteHandler(request);
    }

    // Gateway info endpoint
    if (pathname === '/api/gateway/info') {
      return this.getGatewayInfo();
    }

    // Gateway stats endpoint
    if (pathname === '/api/gateway/stats') {
      return this.getGatewayStats();
    }

    // 404 for unknown routes
    return new NextResponse(
      JSON.stringify({
        error: 'Not Found',
        message: 'The requested resource was not found',
        path: pathname
      }),
      {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }

  private getGatewayInfo(): NextResponse {
    const info = {
      name: 'API Gateway',
      version: '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      services: {
        auth: gatewayConfig.services.auth.baseUrl,
      user: gatewayConfig.services.user.baseUrl,
      email: gatewayConfig.services.email.baseUrl
      },
      features: [
        'Load Balancing',
        'Circuit Breaker',
        'Rate Limiting',
        'CORS',
        'Security Headers',
        'Request Logging',
        'Health Checks'
      ]
    };

    return new NextResponse(JSON.stringify(info), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  private getGatewayStats(): NextResponse {
    const { requestLogger } = require('./middleware/requestLogger');
    const { loadBalancer } = require('./middleware/loadBalancer');
    const { circuitBreaker } = require('./middleware/circuitBreaker');

    const stats = {
      requestStats: requestLogger.getStats(),
      serviceStatus: {
        auth: loadBalancer.getServiceStatus('auth'),
        user: loadBalancer.getServiceStatus('user'),
        email: loadBalancer.getServiceStatus('email')
      },
      circuitBreakers: circuitBreaker.getAllStates(),
      gateway: {
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        timestamp: new Date().toISOString()
      }
    };

    return new NextResponse(JSON.stringify(stats), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

// Export singleton instance
export const apiGateway = APIGateway.getInstance();
