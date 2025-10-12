import { test, expect } from '@playwright/test';

test.describe('Authentication E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the application
    await page.goto('http://localhost:3000');
  });

  test('should complete full authentication flow', async ({ page }) => {
    // Test user registration
    await test.step('User Registration', async () => {
      const response = await page.request.post('/api/auth/register', {
        data: {
          email: 'e2e-test@example.com',
          password: 'TestPassword123',
          firstName: 'E2E',
          lastName: 'Test'
        }
      });

      expect(response.status()).toBe(201);
      const data = await response.json();
      expect(data.success).toBe(true);
      expect(data.user.email).toBe('e2e-test@example.com');
    });

    // Test user login
    await test.step('User Login', async () => {
      const response = await page.request.post('/api/auth/login/password', {
        data: {
          email: 'e2e-test@example.com',
          password: 'TestPassword123'
        }
      });

      expect(response.status()).toBe(200);
      const data = await response.json();
      expect(data.success).toBe(true);
      expect(data.accessToken).toBeDefined();
      expect(data.refreshToken).toBeDefined();
    });

    // Test protected route access
    await test.step('Protected Route Access', async () => {
      const loginResponse = await page.request.post('/api/auth/login/password', {
        data: {
          email: 'e2e-test@example.com',
          password: 'TestPassword123'
        }
      });

      const loginData = await loginResponse.json();
      const token = loginData.accessToken;

      const protectedResponse = await page.request.get('/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      expect(protectedResponse.status()).toBe(200);
      const userData = await protectedResponse.json();
      expect(userData.user.email).toBe('e2e-test@example.com');
    });

    // Test logout
    await test.step('User Logout', async () => {
      const response = await page.request.post('/api/auth/logout');

      expect(response.status()).toBe(200);
      const data = await response.json();
      expect(data.success).toBe(true);
    });
  });

  test('should handle authentication errors gracefully', async ({ page }) => {
    // Test invalid login credentials
    await test.step('Invalid Login Credentials', async () => {
      const response = await page.request.post('/api/auth/login/password', {
        data: {
          email: 'nonexistent@example.com',
          password: 'wrongpassword'
        }
      });

      expect(response.status()).toBe(401);
      const data = await response.json();
      expect(data.error).toBe('Invalid credentials');
    });

    // Test rate limiting
    await test.step('Rate Limiting', async () => {
      const promises = [];
      for (let i = 0; i < 10; i++) {
        promises.push(
          page.request.post('/api/auth/login/password', {
            data: {
              email: 'test@example.com',
              password: 'wrongpassword'
            }
          })
        );
      }

      const responses = await Promise.all(promises);
      const rateLimitedResponse = responses.find(r => r.status() === 429);
      
      expect(rateLimitedResponse).toBeDefined();
      if (rateLimitedResponse) {
        const data = await rateLimitedResponse.json();
        expect(data.error).toBe('Too many requests');
      }
    });

    // Test unauthorized access to protected routes
    await test.step('Unauthorized Access', async () => {
      const response = await page.request.get('/api/auth/me');

      expect(response.status()).toBe(401);
      const data = await response.json();
      expect(data.error).toBe('No token provided');
    });
  });

  test('should handle 2FA authentication flow', async ({ page }) => {
    // Register user with 2FA
    await test.step('Setup 2FA', async () => {
      const registerResponse = await page.request.post('/api/auth/register', {
        data: {
          email: '2fa-test@example.com',
          password: 'TestPassword123',
          firstName: '2FA',
          lastName: 'Test'
        }
      });

      expect(registerResponse.status()).toBe(201);

      // Setup 2FA
      const setupResponse = await page.request.post('/api/auth/advanced/2fa/setup', {
        data: {
          password: 'TestPassword123'
        }
      });

      expect(setupResponse.status()).toBe(200);
      const setupData = await setupResponse.json();
      expect(setupData.secret).toBeDefined();
      expect(setupData.qrCode).toBeDefined();
    });

    // Test 2FA verification
    await test.step('2FA Verification', async () => {
      const verifyResponse = await page.request.post('/api/auth/advanced/2fa/verify', {
        data: {
          token: '123456' // Mock TOTP token
        }
      });

      // This would normally succeed with a valid TOTP token
      expect(verifyResponse.status()).toBe(200);
    });
  });

  test('should handle password reset flow', async ({ page }) => {
    // Request password reset
    await test.step('Request Password Reset', async () => {
      const response = await page.request.post('/api/auth/forgot-password', {
        data: {
          email: 'reset-test@example.com'
        }
      });

      expect(response.status()).toBe(200);
      const data = await response.json();
      expect(data.success).toBe(true);
      expect(data.message).toBe('Password reset email sent');
    });

    // Reset password with token
    await test.step('Reset Password', async () => {
      const response = await page.request.post('/api/auth/reset-password', {
        data: {
          token: 'reset-token-123',
          password: 'NewPassword123'
        }
      });

      expect(response.status()).toBe(200);
      const data = await response.json();
      expect(data.success).toBe(true);
      expect(data.message).toBe('Password reset successfully');
    });
  });

  test('should handle API Gateway routing', async ({ page }) => {
    // Test gateway info endpoint
    await test.step('Gateway Info', async () => {
      const response = await page.request.get('/api/gateway/info');

      expect(response.status()).toBe(200);
      const data = await response.json();
      expect(data.name).toBe('API Gateway');
      expect(data.status).toBe('running');
      expect(data.services).toBeDefined();
    });

    // Test gateway stats endpoint
    await test.step('Gateway Stats', async () => {
      const response = await page.request.get('/api/gateway/stats');

      expect(response.status()).toBe(200);
      const data = await response.json();
      expect(data.uptime).toBeDefined();
      expect(data.memory).toBeDefined();
      expect(data.serviceStatus).toBeDefined();
    });

    // Test health check
    await test.step('Health Check', async () => {
      const response = await page.request.get('/api/health');

      expect(response.status()).toBe(200);
      const data = await response.json();
      expect(data.status).toBe('healthy');
      expect(data.timestamp).toBeDefined();
    });
  });
});
