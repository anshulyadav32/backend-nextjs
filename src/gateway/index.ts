import { NextRequest, NextResponse } from 'next/server';
import { apiGateway } from './server';

// Main gateway handler for Next.js API routes
export async function GET(request: NextRequest) {
  return apiGateway.handleRequest(request);
}

export async function POST(request: NextRequest) {
  return apiGateway.handleRequest(request);
}

export async function PUT(request: NextRequest) {
  return apiGateway.handleRequest(request);
}

export async function DELETE(request: NextRequest) {
  return apiGateway.handleRequest(request);
}

export async function PATCH(request: NextRequest) {
  return apiGateway.handleRequest(request);
}

export async function OPTIONS(request: NextRequest) {
  return apiGateway.handleRequest(request);
}

// Export the gateway instance for direct use
export { apiGateway } from './server';
export { gatewayConfig } from './config';
export { loadBalancer } from './middleware/loadBalancer';
export { circuitBreaker } from './middleware/circuitBreaker';
export { requestLogger } from './middleware/requestLogger';
export { cors } from './middleware/cors';
export { rateLimiter } from './middleware/rateLimiter';
export { security } from './middleware/security';
export { analytics } from './middleware/analytics';
export { cache } from './middleware/cache';
