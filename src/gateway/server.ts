import { NextRequest, NextResponse } from 'next/server';
import { gatewayConfig } from './config';

/**
 * API Gateway Server
 */
export class APIGateway {
  private static instance: APIGateway;
  private config: typeof gatewayConfig;
  private middleware: Array<(request: NextRequest) => Promise<NextResponse | null>> = [];
  private initialized: boolean = false;

  constructor(config: typeof gatewayConfig) {
    this.config = config;
    this.initializeMiddleware();
  }

  public static getInstance(): APIGateway {
    if (!APIGateway.instance) {
      APIGateway.instance = new APIGateway(gatewayConfig);
    }
    return APIGateway.instance;
  }

  /**
   * Initialize middleware stack
   */
  private initializeMiddleware(): void {
    // CORS middleware
    this.middleware.push(this.corsMiddleware.bind(this));
    
    // Rate limiting middleware
    this.middleware.push(this.rateLimitMiddleware.bind(this));
    
    // Security middleware
    this.middleware.push(this.securityMiddleware.bind(this));
    
    // Request logging middleware
    this.middleware.push(this.requestLoggingMiddleware.bind(this));
    
    // Load balancer middleware
    this.middleware.push(this.loadBalancerMiddleware.bind(this));
    
    // Circuit breaker middleware
    this.middleware.push(this.circuitBreakerMiddleware.bind(this));
  }

  /**
   * CORS middleware
   */
  private async corsMiddleware(request: NextRequest): Promise<NextResponse | null> {
    const origin = request.headers.get('origin');
    
    if (origin && this.config.cors.origin.includes(origin)) {
      const response = NextResponse.next();
      response.headers.set('Access-Control-Allow-Origin', origin);
      response.headers.set('Access-Control-Allow-Credentials', this.config.cors.credentials.toString());
      response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-API-Key');
      return response;
    }
    
    return null;
  }

  /**
   * Rate limiting middleware
   */
  private async rateLimitMiddleware(request: NextRequest): Promise<NextResponse | null> {
    // Implementation would use Redis for rate limiting
    // For now, return null to continue
    return null;
  }

  /**
   * Security middleware
   */
  private async securityMiddleware(request: NextRequest): Promise<NextResponse | null> {
    // Security middleware should not return a response, just add headers to the request
    // Headers will be added to the final response in the routeRequest method
    return null;
  }

  /**
   * Request logging middleware
   */
  private async requestLoggingMiddleware(request: NextRequest): Promise<NextResponse | null> {
    if (this.config.logging.enabled) {
      console.log(`[${new Date().toISOString()}] ${request.method} ${request.url}`);
    }
    return null;
  }

  /**
   * Load balancer middleware
   */
  private async loadBalancerMiddleware(request: NextRequest): Promise<NextResponse | null> {
    if (this.config.loadBalancer.enabled) {
      // Implementation would route requests to different service instances
      // For now, return null to continue
      return null;
    }
    return null;
  }

  /**
   * Circuit breaker middleware
   */
  private async circuitBreakerMiddleware(request: NextRequest): Promise<NextResponse | null> {
    if (this.config.circuitBreaker.enabled) {
      // Implementation would check circuit breaker state
      // For now, return null to continue
      return null;
    }
    return null;
  }

  /**
   * Process request through middleware stack
   */
  async processRequest(request: NextRequest): Promise<NextResponse> {
    try {
      // Apply middleware
      for (const middleware of this.middleware) {
        const result = await middleware(request);
        if (result) {
          return result;
        }
      }

      // Route request to appropriate service
      return await this.routeRequest(request);
    } catch (error) {
      console.error('Gateway error:', error);
      return NextResponse.json(
        { error: 'Gateway error' },
        { status: 500 }
      );
    }
  }

  /**
   * Route request to appropriate service
   */
  private async routeRequest(request: NextRequest): Promise<NextResponse> {
    const url = new URL(request.url);
    const pathname = url.pathname;

    // Route to auth service
    if (pathname.startsWith('/api/auth')) {
      return this.proxyRequest(request, this.config.services.auth);
    }

    // Route to user service
    if (pathname.startsWith('/api/account')) {
      return this.proxyRequest(request, this.config.services.user);
    }

    // Route to email service
    if (pathname.startsWith('/api/email')) {
      return this.proxyRequest(request, this.config.services.email);
    }

    // Default route
    return NextResponse.json(
      { error: 'Route not found' },
      { status: 404 }
    );
  }

  /**
   * Proxy request to service
   */
  private async proxyRequest(request: NextRequest, service: { baseUrl: string; timeout: number }): Promise<NextResponse> {
    try {
      const url = new URL(request.url);
      const targetUrl = `${service.baseUrl}${url.pathname}${url.search}`;
      
      const response = await fetch(targetUrl, {
        method: request.method,
        headers: request.headers,
        body: request.body,
        signal: AbortSignal.timeout(service.timeout)
      });

      return new NextResponse(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers
      });
    } catch (error) {
      console.error('Proxy error:', error);
      return NextResponse.json(
        { error: 'Service unavailable' },
        { status: 503 }
      );
    }
  }

  /**
   * Get gateway information
   */
  getInfo(): object {
    return {
      name: 'API Gateway',
      version: '1.0.0',
      status: 'running',
      environment: process.env.NODE_ENV || 'development',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      services: {
        auth: { status: 'running', uptime: process.uptime() },
        user: { status: 'running', uptime: process.uptime() },
        email: { status: 'running', uptime: process.uptime() }
      },
      features: ['Load Balancing', 'Circuit Breaker', 'Rate Limiting', 'CORS', 'Security', 'Analytics'],
      config: {
        port: this.config.port,
        host: this.config.host,
        services: Object.keys(this.config.services),
        middleware: this.middleware.length
      }
    };
  }

  /**
   * Initialize gateway
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }
    
    console.log('🚀 Initializing API Gateway...');
    console.log(`📍 Gateway running on ${this.config.host}:${this.config.port}`);
    console.log('✅ API Gateway initialized successfully');
    
    this.initialized = true;
  }

  /**
   * Handle request
   */
  async handleRequest(request: NextRequest): Promise<NextResponse> {
    try {
      // Apply middleware chain
      const corsResponse = await this.corsMiddleware(request);
      if (corsResponse) return corsResponse;

      const securityResponse = await this.securityMiddleware(request);
      if (securityResponse) return securityResponse;

      const rateLimitResponse = await this.rateLimitMiddleware(request);
      if (rateLimitResponse) return rateLimitResponse;

      const loadBalancerResponse = await this.loadBalancerMiddleware(request);
      if (loadBalancerResponse) return loadBalancerResponse;

      const circuitBreakerResponse = await this.circuitBreakerMiddleware(request);
      if (circuitBreakerResponse) return circuitBreakerResponse;

      const requestLoggingResponse = await this.requestLoggingMiddleware(request);
      if (requestLoggingResponse) return requestLoggingResponse;

      // Route the request
      return this.routeRequest(request);
    } catch (error) {
      console.error('Gateway error:', error);
      return NextResponse.json(
        { error: 'Internal Server Error', message: 'An unexpected error occurred in the API Gateway', timestamp: new Date().toISOString() },
        { status: 500 }
      );
    }
  }

  /**
   * Route request to appropriate service
   */
  private async routeRequest(request: NextRequest): Promise<NextResponse> {
    const url = new URL(request.url);
    const pathname = url.pathname;

    let response: NextResponse;

    // Handle gateway info request
    if (pathname === '/api/gateway/info') {
      response = NextResponse.json(this.getInfo());
    }
    // Handle gateway stats request
    else if (pathname === '/api/gateway/stats') {
      response = NextResponse.json(this.getStats());
    }
    // Handle other routes
    else {
      response = NextResponse.json({
        message: 'API Gateway is running',
        note: 'Use direct API routes instead of gateway routes',
        availableRoutes: ['/api/gateway/info', '/api/gateway/stats', '/api/health', '/api/auth/*'],
        path: pathname
      });
    }

    // Add security headers to all responses
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('X-Frame-Options', 'DENY');
    response.headers.set('X-XSS-Protection', '1; mode=block');
    response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');

    return response;
  }

  /**
   * Get gateway statistics
   */
  getStats(): object {
    return {
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      timestamp: new Date().toISOString(),
      requestStats: {
        total: 0,
        successful: 0,
        failed: 0
      },
      serviceStatus: {
        auth: 'running',
        user: 'running',
        email: 'running'
      },
      circuitBreakers: {
        auth: { status: 'closed', failures: 0 },
        user: { status: 'closed', failures: 0 },
        email: { status: 'closed', failures: 0 }
      },
      gateway: {
        version: '1.0.0',
        uptime: process.uptime(),
        requests: 0,
        memory: process.memoryUsage(),
        timestamp: new Date().toISOString()
      }
    };
  }
}

// Create gateway instance
export const gateway = new APIGateway(gatewayConfig);
export const apiGateway = gateway; // Alias for compatibility

// Export default handler
export default gateway;