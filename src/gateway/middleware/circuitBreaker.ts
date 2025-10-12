import { NextRequest, NextResponse } from 'next/server';

interface CircuitBreakerState {
  state: 'CLOSED' | 'OPEN' | 'HALF_OPEN';
  failureCount: number;
  lastFailureTime: number;
  successCount: number;
}

class CircuitBreaker {
  private breakers: Map<string, CircuitBreakerState> = new Map();
  private readonly failureThreshold: number;
  private readonly timeout: number;
  private readonly successThreshold: number;

  constructor(
    failureThreshold: number = 5,
    timeout: number = 60000, // 1 minute
    successThreshold: number = 3
  ) {
    this.failureThreshold = failureThreshold;
    this.timeout = timeout;
    this.successThreshold = successThreshold;
  }

  public async execute<T>(
    serviceName: string,
    operation: () => Promise<T>
  ): Promise<T> {
    const breaker = this.getOrCreateBreaker(serviceName);
    
    if (breaker.state === 'OPEN') {
      if (Date.now() - breaker.lastFailureTime > this.timeout) {
        breaker.state = 'HALF_OPEN';
        breaker.successCount = 0;
      } else {
        throw new Error(`Circuit breaker is OPEN for service: ${serviceName}`);
      }
    }

    try {
      const result = await operation();
      this.onSuccess(breaker);
      return result;
    } catch (error) {
      this.onFailure(breaker);
      throw error;
    }
  }

  private getOrCreateBreaker(serviceName: string): CircuitBreakerState {
    if (!this.breakers.has(serviceName)) {
      this.breakers.set(serviceName, {
        state: 'CLOSED',
        failureCount: 0,
        lastFailureTime: 0,
        successCount: 0
      });
    }
    return this.breakers.get(serviceName)!;
  }

  private onSuccess(breaker: CircuitBreakerState) {
    breaker.failureCount = 0;
    breaker.successCount++;
    
    if (breaker.state === 'HALF_OPEN' && breaker.successCount >= this.successThreshold) {
      breaker.state = 'CLOSED';
    }
  }

  private onFailure(breaker: CircuitBreakerState) {
    breaker.failureCount++;
    breaker.lastFailureTime = Date.now();
    
    if (breaker.failureCount >= this.failureThreshold) {
      breaker.state = 'OPEN';
    }
  }

  public getState(serviceName: string) {
    const breaker = this.breakers.get(serviceName);
    return breaker ? {
      service: serviceName,
      state: breaker.state,
      failureCount: breaker.failureCount,
      successCount: breaker.successCount,
      lastFailureTime: new Date(breaker.lastFailureTime).toISOString()
    } : null;
  }

  public getAllStates() {
    return Array.from(this.breakers.entries()).map(([service, state]) => ({
      service,
      state: state.state,
      failureCount: state.failureCount,
      successCount: state.successCount,
      lastFailureTime: new Date(state.lastFailureTime).toISOString()
    }));
  }
}

export const circuitBreaker = new CircuitBreaker();

export function circuitBreakerMiddleware(request: NextRequest) {
  const serviceName = request.headers.get('X-Service-Name');
  
  if (serviceName) {
    const breaker = circuitBreaker.getState(serviceName);
    
    if (breaker && breaker.state === 'OPEN') {
      return new NextResponse(
        JSON.stringify({
          error: 'Service Temporarily Unavailable',
          message: `Circuit breaker is OPEN for service: ${serviceName}`,
          service: serviceName,
          retryAfter: 60 // seconds
        }),
        {
          status: 503,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': '60',
            'X-Circuit-Breaker': 'OPEN'
          }
        }
      );
    }
  }

  return null;
}
