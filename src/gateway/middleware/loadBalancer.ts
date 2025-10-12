import { NextRequest, NextResponse } from 'next/server';
import { gatewayConfig } from '../config';

interface ServiceInstance {
  url: string;
  weight: number;
  healthy: boolean;
  lastCheck: number;
}

class LoadBalancer {
  private services: Map<string, ServiceInstance[]> = new Map();
  private roundRobinCounters: Map<string, number> = new Map();

  constructor() {
    this.initializeServices();
  }

  private initializeServices() {
    // Initialize service instances
    this.services.set('auth', [
      { url: gatewayConfig.services.auth.baseUrl, weight: 1, healthy: true, lastCheck: Date.now() }
    ]);
    
    this.services.set('user', [
      { url: gatewayConfig.services.user.baseUrl, weight: 1, healthy: true, lastCheck: Date.now() }
    ]);
    
    this.services.set('email', [
      { url: gatewayConfig.services.email.baseUrl, weight: 1, healthy: true, lastCheck: Date.now() }
    ]);
  }

  public getServiceUrl(serviceName: string): string {
    const instances = this.services.get(serviceName);
    if (!instances || instances.length === 0) {
      throw new Error(`No instances available for service: ${serviceName}`);
    }

    // Filter healthy instances
    const healthyInstances = instances.filter(instance => instance.healthy);
    
    if (healthyInstances.length === 0) {
      throw new Error(`No healthy instances available for service: ${serviceName}`);
    }

    // Round-robin load balancing
    const counter = this.roundRobinCounters.get(serviceName) || 0;
    const selectedInstance = healthyInstances[counter % healthyInstances.length];
    
    this.roundRobinCounters.set(serviceName, counter + 1);
    
    return selectedInstance.url;
  }

  public async healthCheck(serviceName: string): Promise<boolean> {
    const instances = this.services.get(serviceName);
    if (!instances) return false;

    for (const instance of instances) {
      try {
        const response = await fetch(`${instance.url}/health`, {
          method: 'GET',
          timeout: 5000
        });
        
        instance.healthy = response.ok;
        instance.lastCheck = Date.now();
      } catch (error) {
        instance.healthy = false;
        instance.lastCheck = Date.now();
      }
    }

    return instances.some(instance => instance.healthy);
  }

  public getServiceStatus(serviceName: string) {
    const instances = this.services.get(serviceName);
    if (!instances) return null;

    return {
      service: serviceName,
      totalInstances: instances.length,
      healthyInstances: instances.filter(i => i.healthy).length,
      instances: instances.map(instance => ({
        url: instance.url,
        healthy: instance.healthy,
        lastCheck: new Date(instance.lastCheck).toISOString()
      }))
    };
  }
}

export const loadBalancer = new LoadBalancer();

export function loadBalancerMiddleware(request: NextRequest) {
  const serviceName = getServiceNameFromPath(request.url);
  
  if (serviceName) {
    try {
      const serviceUrl = loadBalancer.getServiceUrl(serviceName);
      // Add service URL to request headers for downstream processing
      request.headers.set('X-Service-URL', serviceUrl);
      request.headers.set('X-Service-Name', serviceName);
    } catch (error) {
      console.error(`Load balancer error for ${serviceName}:`, error);
      return new NextResponse(
        JSON.stringify({
          error: 'Service Unavailable',
          message: `No healthy instances available for ${serviceName}`,
          service: serviceName
        }),
        {
          status: 503,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    }
  }

  return null;
}

function getServiceNameFromPath(url: string): string | null {
  const pathname = new URL(url).pathname;
  
  if (pathname.startsWith('/api/auth/')) return 'auth';
  if (pathname.startsWith('/api/account/')) return 'user';
  if (pathname.startsWith('/api/email/')) return 'email';
  
  return null;
}
