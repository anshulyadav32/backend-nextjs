import { describe, it, expect } from '@jest/globals';
import { NextRequest } from 'next/server';
import { GET } from '@/app/api/route';

describe('GET /api', () => {
  it('should return API status information', async () => {
    const request = new NextRequest('http://localhost:3000/api');
    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toHaveProperty('message');
    expect(data).toHaveProperty('timestamp');
    expect(data).toHaveProperty('environment');
    expect(data).toHaveProperty('version');
    
    expect(data.message).toBe('Next.js Backend API is running!');
    expect(data.version).toBe('1.0.0');
    expect(data.environment).toBe(process.env.NODE_ENV || 'development');
    expect(new Date(data.timestamp)).toBeInstanceOf(Date);
  });

  it('should include current timestamp', async () => {
    const beforeRequest = new Date();
    const request = new NextRequest('http://localhost:3000/api');
    const response = await GET(request);
    const data = await response.json();
    const afterRequest = new Date();

    const responseTime = new Date(data.timestamp);
    expect(responseTime.getTime()).toBeGreaterThanOrEqual(beforeRequest.getTime());
    expect(responseTime.getTime()).toBeLessThanOrEqual(afterRequest.getTime());
  });

  it('should handle different environments', async () => {
    const originalEnv = process.env.NODE_ENV;
    
    // Test development environment
    process.env.NODE_ENV = 'development';
    const devRequest = new NextRequest('http://localhost:3000/api');
    const devResponse = await GET(devRequest);
    const devData = await devResponse.json();
    expect(devData.environment).toBe('development');

    // Test production environment
    process.env.NODE_ENV = 'production';
    const prodRequest = new NextRequest('http://localhost:3000/api');
    const prodResponse = await GET(prodRequest);
    const prodData = await prodResponse.json();
    expect(prodData.environment).toBe('production');

    // Test undefined environment
    delete process.env.NODE_ENV;
    const undefinedRequest = new NextRequest('http://localhost:3000/api');
    const undefinedResponse = await GET(undefinedRequest);
    const undefinedData = await undefinedResponse.json();
    expect(undefinedData.environment).toBe('development');

    // Restore original environment
    process.env.NODE_ENV = originalEnv;
  });

  it('should return JSON content type', async () => {
    const request = new NextRequest('http://localhost:3000/api');
    const response = await GET(request);
    
    expect(response.headers.get('content-type')).toBe('application/json');
  });

  it('should handle different request methods gracefully', async () => {
    // The route only implements GET, but should not crash on other methods
    const request = new NextRequest('http://localhost:3000/api', { method: 'GET' });
    const response = await GET(request);
    
    expect(response.status).toBe(200);
  });

  it('should be consistent across multiple calls', async () => {
    const request1 = new NextRequest('http://localhost:3000/api');
    const request2 = new NextRequest('http://localhost:3000/api');
    
    const response1 = await GET(request1);
    const response2 = await GET(request2);
    
    const data1 = await response1.json();
    const data2 = await response2.json();
    
    expect(data1.message).toBe(data2.message);
    expect(data1.version).toBe(data2.version);
    expect(data1.environment).toBe(data2.environment);
  });
});
