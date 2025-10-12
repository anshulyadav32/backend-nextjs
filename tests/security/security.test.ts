import { test, expect } from '@playwright/test'

test.describe('Security Tests', () => {
  test('XSS protection works correctly', async ({ page }) => {
    await page.goto('/')
    
    // Try to inject script
    const maliciousScript = '<script>alert("XSS")</script>'
    await page.fill('input[name="search"]', maliciousScript)
    await page.click('button[type="submit"]')
    
    // Check that script is not executed
    const alertDialog = page.on('dialog', dialog => dialog.accept())
    await expect(alertDialog).not.toBeDefined()
  })

  test('CSRF protection is enabled', async ({ page }) => {
    // Try to make request without CSRF token
    const response = await page.request.post('/api/users', {
      data: { name: 'Test User' }
    })
    
    // Should be rejected due to missing CSRF token
    expect(response.status()).toBe(403)
  })

  test('SQL injection protection works', async ({ page }) => {
    await page.goto('/login')
    
    // Try SQL injection in email field
    const sqlInjection = "admin' OR '1'='1' --"
    await page.fill('input[name="email"]', sqlInjection)
    await page.fill('input[name="password"]', 'password')
    await page.click('button[type="submit"]')
    
    // Should not be able to login
    await expect(page.locator('text=Invalid credentials')).toBeVisible()
  })

  test('authentication headers are secure', async ({ page }) => {
    const response = await page.goto('/')
    
    // Check security headers
    const headers = response?.headers()
    expect(headers?.['x-frame-options']).toBe('DENY')
    expect(headers?.['x-content-type-options']).toBe('nosniff')
    expect(headers?.['x-xss-protection']).toBe('1; mode=block')
    expect(headers?.['strict-transport-security']).toContain('max-age')
  })

  test('sensitive data is not exposed in client', async ({ page }) => {
    await page.goto('/')
    
    // Check that sensitive data is not in page source
    const content = await page.content()
    expect(content).not.toContain('password')
    expect(content).not.toContain('secret')
    expect(content).not.toContain('api-key')
  })

  test('file upload security works', async ({ page }) => {
    await page.goto('/upload')
    
    // Try to upload malicious file
    const filePath = 'tests/fixtures/malicious.js'
    await page.setInputFiles('input[type="file"]', filePath)
    await page.click('button[type="submit"]')
    
    // Should be rejected
    await expect(page.locator('text=Invalid file type')).toBeVisible()
  })

  test('rate limiting works correctly', async ({ page }) => {
    // Make multiple rapid requests
    const promises = []
    for (let i = 0; i < 10; i++) {
      promises.push(page.request.post('/api/login', {
        data: { email: 'test@example.com', password: 'password' }
      }))
    }
    
    const responses = await Promise.all(promises)
    
    // Some requests should be rate limited
    const rateLimitedResponses = responses.filter(r => r.status() === 429)
    expect(rateLimitedResponses.length).toBeGreaterThan(0)
  })

  test('session security works correctly', async ({ page }) => {
    // Login
    await page.goto('/login')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    
    // Check session cookie security
    const cookies = await page.context().cookies()
    const sessionCookie = cookies.find(c => c.name === 'session')
    
    expect(sessionCookie?.httpOnly).toBe(true)
    expect(sessionCookie?.secure).toBe(true)
    expect(sessionCookie?.sameSite).toBe('Strict')
  })

  test('content security policy is enforced', async ({ page }) => {
    const response = await page.goto('/')
    const headers = response?.headers()
    
    expect(headers?.['content-security-policy']).toBeDefined()
    expect(headers?.['content-security-policy']).toContain("script-src 'self'")
    expect(headers?.['content-security-policy']).toContain("style-src 'self'")
  })

  test('authentication bypass attempts are blocked', async ({ page }) => {
    // Try to access protected route without authentication
    await page.goto('/admin')
    await expect(page).toHaveURL('/login')
    
    // Try to access with invalid token
    await page.goto('/admin?token=invalid-token')
    await expect(page).toHaveURL('/login')
    
    // Try to access with expired token
    await page.goto('/admin?token=expired-token')
    await expect(page).toHaveURL('/login')
  })
})
