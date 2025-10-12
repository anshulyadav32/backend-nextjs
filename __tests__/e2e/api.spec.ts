import { test, expect } from '@playwright/test';

test.describe('API Endpoints', () => {
  const baseURL = process.env.BASE_URL || 'http://localhost:3000';

  test.beforeEach(async ({ page }) => {
    // Set up any necessary test data or authentication
  });

  test.describe('Health Check', () => {
    test('should return health status', async ({ request }) => {
      const response = await request.get(`${baseURL}/api/health`);
      expect(response.status()).toBe(200);
      
      const data = await response.json();
      expect(data).toHaveProperty('status', 'ok');
      expect(data).toHaveProperty('timestamp');
    });
  });

  test.describe('Authentication', () => {
    test('should register a new user', async ({ request }) => {
      const userData = {
        email: `test-${Date.now()}@example.com`,
        password: 'TestPassword123!',
        firstName: 'Test',
        lastName: 'User'
      };

      const response = await request.post(`${baseURL}/api/auth/register`, {
        data: userData
      });

      expect(response.status()).toBe(201);
      const data = await response.json();
      expect(data).toHaveProperty('user');
      expect(data.user.email).toBe(userData.email);
    });

    test('should login with valid credentials', async ({ request }) => {
      // First register a user
      const userData = {
        email: `test-${Date.now()}@example.com`,
        password: 'TestPassword123!',
        firstName: 'Test',
        lastName: 'User'
      };

      await request.post(`${baseURL}/api/auth/register`, {
        data: userData
      });

      // Then login
      const loginData = {
        email: userData.email,
        password: userData.password
      };

      const response = await request.post(`${baseURL}/api/auth/login/password`, {
        data: loginData
      });

      expect(response.status()).toBe(200);
      const data = await response.json();
      expect(data).toHaveProperty('accessToken');
      expect(data).toHaveProperty('refreshToken');
      expect(data).toHaveProperty('user');
    });

  test.describe('API Gateway', () => {
      test('should return gateway info', async ({ request }) => {
        const response = await request.get(`${baseURL}/api/gateway/info`);
        expect(response.status()).toBe(200);
        
        const data = await response.json();
        expect(data).toHaveProperty('name', 'API Gateway');
        expect(data).toHaveProperty('version');
        expect(data).toHaveProperty('status', 'running');
      });

      test('should return gateway stats', async ({ request }) => {
        const response = await request.get(`${baseURL}/api/gateway/stats`);
        expect(response.status()).toBe(200);
        
        const data = await response.json();
        expect(data).toHaveProperty('uptime');
        expect(data).toHaveProperty('memory');
        expect(data).toHaveProperty('requestStats');
      });
    });

  test.describe('Rate Limiting', () => {
    test('should enforce rate limits', async ({ request }) => {
      const requests = Array(10).fill(null).map(() => 
        request.get(`${baseURL}/api/health`)
      );

      const responses = await Promise.all(requests);
      
      // Some requests should be rate limited
      const rateLimitedResponses = responses.filter(r => r.status() === 429);
      expect(rateLimitedResponses.length).toBeGreaterThan(0);
    });
  });

  test.describe('Error Handling', () => {
    test('should handle invalid endpoints gracefully', async ({ request }) => {
      const response = await request.get(`${baseURL}/api/nonexistent`);
      expect(response.status()).toBe(404);
    });

    test('should handle malformed requests', async ({ request }) => {
      const response = await request.post(`${baseURL}/api/auth/login/password`, {
        data: 'invalid json'
      });
      expect(response.status()).toBe(400);
    });
  });

  test.describe('Security', () => {
    test('should require authentication for protected routes', async ({ request }) => {
      const response = await request.get(`${baseURL}/api/account`);
      expect(response.status()).toBe(401);
    });

    test('should handle CORS properly', async ({ request }) => {
      const response = await request.options(`${baseURL}/api/health`, {
        headers: {
          'Origin': 'https://example.com',
          'Access-Control-Request-Method': 'GET'
        }
      });
      
      expect(response.headers()['access-control-allow-origin']).toBeDefined();
    });
  });
});
