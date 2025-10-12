import { NextRequest, NextResponse } from 'next/server';
import { gatewayConfig } from '../config';

export async function healthRouteHandler(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    // Check gateway health
    const gatewayHealth = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: '1.0.0',
      environment: process.env.NODE_ENV || 'development'
    };
    
    // Check service health
    const serviceHealth = await checkServiceHealth();
    
    const responseTime = Date.now() - startTime;
    
    const healthData = {
      gateway: gatewayHealth,
      services: serviceHealth,
      responseTime: `${responseTime}ms`,
      status: serviceHealth.every(service => service.status === 'healthy') ? 'healthy' : 'degraded'
    };
    
    return new NextResponse(JSON.stringify(healthData), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'X-Gateway': 'true',
        'X-Response-Time': `${responseTime}ms`
      }
    });
    
  } catch (error) {
    console.error('Health check error:', error);
    return new NextResponse(
      JSON.stringify({
        status: 'unhealthy',
        error: 'Health check failed',
        timestamp: new Date().toISOString()
      }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}

async function checkServiceHealth() {
  const services = [
    { name: 'auth', url: gatewayConfig.services.auth.baseUrl },
    { name: 'user', url: gatewayConfig.services.user.baseUrl },
    { name: 'email', url: gatewayConfig.services.email.baseUrl }
  ];
  
  const healthChecks = services.map(async (service) => {
    try {
      const response = await fetch(`${service.url}/health`, {
        method: 'GET',
        timeout: 5000
      });
      
      return {
        name: service.name,
        status: response.ok ? 'healthy' : 'unhealthy',
        responseTime: response.headers.get('X-Response-Time') || 'unknown'
      };
    } catch (error) {
      return {
        name: service.name,
        status: 'unhealthy',
        error: 'Connection failed'
      };
    }
  });
  
  return Promise.all(healthChecks);
}
