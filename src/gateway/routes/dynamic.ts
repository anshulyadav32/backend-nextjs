import { NextRequest, NextResponse } from 'next/server';
import { gatewayConfig } from '../config';
import { loadBalancer } from '../middleware/loadBalancer';
import { circuitBreaker } from '../middleware/circuitBreaker';
import { cacheMiddleware } from '../middleware/cache';
import { analyticsMiddleware } from '../middleware/analytics';

export interface RouteConfig {
  path: string;
  service: string;
  methods: string[];
  cache?: {
    enabled: boolean;
    ttl: number;
  };
  rateLimit?: {
    enabled: boolean;
    max: number;
    windowMs: number;
  };
  auth?: {
    required: boolean;
    roles?: string[];
  };
}

export class DynamicRouter {
  private static instance: DynamicRouter;
  private routes: Map<string, RouteConfig> = new Map();

  private constructor() {
    this.initializeRoutes();
  }

  public static getInstance(): DynamicRouter {
    if (!DynamicRouter.instance) {
      DynamicRouter.instance = new DynamicRouter();
    }
    return DynamicRouter.instance;
  }

  private initializeRoutes() {
    // Authentication routes
    this.addRoute({
      path: '/api/auth',
      service: 'auth',
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      auth: { required: false },
      rateLimit: { enabled: true, max: 10, windowMs: 900000 } // 10 requests per 15 minutes
    });

    // Account routes
    this.addRoute({
      path: '/api/account',
      service: 'user',
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      auth: { required: true, roles: ['user', 'admin', 'superadmin'] },
      cache: { enabled: true, ttl: 300 }
    });

    // Email routes
    this.addRoute({
      path: '/api/email',
      service: 'email',
      methods: ['POST'],
      auth: { required: true, roles: ['user', 'admin', 'superadmin'] },
      rateLimit: { enabled: true, max: 5, windowMs: 3600000 } // 5 emails per hour
    });

    // Admin routes
    this.addRoute({
      path: '/api/admin',
      service: 'admin',
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      auth: { required: true, roles: ['admin', 'superadmin'] },
      cache: { enabled: true, ttl: 60 }
    });

    // Public routes
    this.addRoute({
      path: '/api/public',
      service: 'public',
      methods: ['GET'],
      auth: { required: false },
      cache: { enabled: true, ttl: 600 } // 10 minutes
    });
  }

  private addRoute(config: RouteConfig) {
    this.routes.set(config.path, config);
  }

  public async routeRequest(request: NextRequest): Promise<NextResponse> {
    const { pathname, method } = new URL(request.url);
    
    // Find matching route
    const route = this.findMatchingRoute(pathname);
    if (!route) {
      return new NextResponse(
        JSON.stringify({
          error: 'Not Found',
          message: 'No route found for this endpoint',
          path: pathname
        }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Check if method is allowed
    if (!route.methods.includes(method)) {
      return new NextResponse(
        JSON.stringify({
          error: 'Method Not Allowed',
          message: `Method ${method} not allowed for this endpoint`
        }),
        { status: 405, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Check authentication
    if (route.auth?.required) {
      const authResponse = await this.checkAuthentication(request, route);
      if (authResponse) return authResponse;
    }

    // Check rate limiting
    if (route.rateLimit?.enabled) {
      const rateLimitResponse = await this.checkRateLimit(request, route);
      if (rateLimitResponse) return rateLimitResponse;
    }

    // Check cache
    if (route.cache?.enabled) {
      const cachedResponse = await cacheMiddleware.getCachedResponse(request, {
        enabled: true,
        ttl: route.cache.ttl,
        keyPrefix: 'gateway:',
        varyByHeaders: ['authorization'],
        varyByQuery: []
      });
      
      if (cachedResponse) {
        return cachedResponse;
      }
    }

    // Route to service
    return await this.forwardToService(request, route);
  }

  private findMatchingRoute(pathname: string): RouteConfig | null {
    for (const [path, config] of this.routes) {
      if (pathname.startsWith(path)) {
        return config;
      }
    }
    return null;
  }

  private async checkAuthentication(request: NextRequest, route: RouteConfig): Promise<NextResponse | null> {
    const authHeader = request.headers.get('authorization');
    
    if (!authHeader?.startsWith('Bearer ')) {
      return new NextResponse(
        JSON.stringify({
          error: 'Unauthorized',
          message: 'Authentication required'
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // In a real implementation, you would verify the JWT token here
    // For now, we'll just check if the header exists
    const token = authHeader.substring(7);
    
    // TODO: Implement JWT verification
    // const payload = await verifyJWT(token);
    // if (!payload) return unauthorized response;
    
    // Check role-based access
    if (route.auth?.roles) {
      // TODO: Implement role checking
      // const userRole = payload.role;
      // if (!route.auth.roles.includes(userRole)) return forbidden response;
    }

    return null;
  }

  private async checkRateLimit(request: NextRequest, route: RouteConfig): Promise<NextResponse | null> {
    const identifier = this.getRateLimitIdentifier(request);
    const key = `rate_limit:${route.path}:${identifier}`;
    
    // TODO: Implement rate limiting logic
    // const current = await cache.get(key) || 0;
    // if (current >= route.rateLimit.max) return rate limit response;
    // await cache.incr(key);
    // await cache.expire(key, route.rateLimit.windowMs / 1000);
    
    return null;
  }

  private async forwardToService(request: NextRequest, route: RouteConfig): Promise<NextResponse> {
    const startTime = Date.now();
    
    try {
      // Get service URL from load balancer
      const serviceUrl = loadBalancer.getServiceUrl(route.service);
      const targetUrl = `${serviceUrl}${request.url.replace('/api/gateway', '')}`;
      
      // Prepare headers
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
        'User-Agent': 'API-Gateway/1.0',
        'X-Forwarded-For': request.headers.get('x-forwarded-for') || 'unknown',
        'X-Original-URL': request.url
      };
      
      // Forward authorization header
      const authHeader = request.headers.get('authorization');
      if (authHeader) {
        headers['Authorization'] = authHeader;
      }
      
      // Forward request
      const response = await fetch(targetUrl, {
        method: request.method,
        headers,
        body: request.method !== 'GET' ? await request.text() : undefined,
      });
      
      const data = await response.text();
      const responseTime = Date.now() - startTime;
      
      const gatewayResponse = new NextResponse(data, {
        status: response.status,
        headers: {
          'Content-Type': 'application/json',
          'X-Service': route.service,
          'X-Gateway': 'true',
          'X-Response-Time': `${responseTime}ms`
        }
      });
      
      // Cache response if enabled
      if (route.cache?.enabled) {
        await cacheMiddleware.setCachedResponse(request, gatewayResponse, {
          enabled: true,
          ttl: route.cache.ttl,
          keyPrefix: 'gateway:',
          varyByHeaders: ['authorization'],
          varyByQuery: []
        });
      }
      
      // Track analytics
      await analyticsMiddleware.trackRequest(request, gatewayResponse, responseTime);
      
      return gatewayResponse;
      
    } catch (error) {
      console.error(`Service ${route.service} error:`, error);
      
      const response = new NextResponse(
        JSON.stringify({
          error: 'Service Unavailable',
          message: `${route.service} service is currently unavailable`,
          service: route.service
        }),
        {
          status: 503,
          headers: { 'Content-Type': 'application/json' }
        }
      );
      
      await analyticsMiddleware.trackRequest(request, response, Date.now() - startTime, error instanceof Error ? error.message : 'Unknown error');
      
      return response;
    }
  }

  private getRateLimitIdentifier(request: NextRequest): string {
    // Use user ID if available, otherwise IP address
    const userId = request.headers.get('X-User-ID');
    if (userId) return userId;
    
    const forwarded = request.headers.get('x-forwarded-for');
    return forwarded ? forwarded.split(',')[0].trim() : 'unknown';
  }

  // Add new route dynamically
  public addRoute(config: RouteConfig): void {
    this.routes.set(config.path, config);
  }

  // Remove route
  public removeRoute(path: string): void {
    this.routes.delete(path);
  }

  // Get all routes
  public getRoutes(): RouteConfig[] {
    return Array.from(this.routes.values());
  }
}

export const dynamicRouter = DynamicRouter.getInstance();
