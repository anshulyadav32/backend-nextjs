import { test, expect } from '@playwright/test'

test.describe('Regression Tests', () => {
  test('login functionality still works after updates', async ({ page }) => {
    await page.goto('/login')
    
    // Test that login form still exists and works
    await expect(page.locator('input[name="email"]')).toBeVisible()
    await expect(page.locator('input[name="password"]')).toBeVisible()
    await expect(page.locator('button[type="submit"]')).toBeVisible()
    
    // Test login functionality
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    
    // Should still redirect to dashboard
    await expect(page).toHaveURL('/dashboard')
  })

  test('navigation menu still works correctly', async ({ page }) => {
    await page.goto('/')
    
    // Test all navigation links
    const navLinks = [
      { text: 'Home', url: '/' },
      { text: 'About', url: '/about' },
      { text: 'Contact', url: '/contact' },
      { text: 'Products', url: '/products' }
    ]
    
    for (const link of navLinks) {
      await page.click(`text=${link.text}`)
      await expect(page).toHaveURL(link.url)
      await page.goBack()
    }
  })

  test('form validation still works', async ({ page }) => {
    await page.goto('/register')
    
    // Test that validation still works
    await page.click('button[type="submit"]')
    
    await expect(page.locator('text=Name is required')).toBeVisible()
    await expect(page.locator('text=Email is required')).toBeVisible()
    await expect(page.locator('text=Password is required')).toBeVisible()
  })

  test('responsive design still works', async ({ page }) => {
    // Test desktop view
    await page.setViewportSize({ width: 1920, height: 1080 })
    await page.goto('/')
    await expect(page.locator('[data-testid="desktop-nav"]')).toBeVisible()
    
    // Test tablet view
    await page.setViewportSize({ width: 768, height: 1024 })
    await page.reload()
    await expect(page.locator('[data-testid="tablet-nav"]')).toBeVisible()
    
    // Test mobile view
    await page.setViewportSize({ width: 375, height: 667 })
    await page.reload()
    await expect(page.locator('[data-testid="mobile-nav"]')).toBeVisible()
  })

  test('API endpoints still respond correctly', async ({ page }) => {
    // Test health endpoint
    const healthResponse = await page.request.get('/api/health')
    expect(healthResponse.status()).toBe(200)
    
    // Test users endpoint
    const usersResponse = await page.request.get('/api/users')
    expect(usersResponse.status()).toBe(200)
    
    // Test products endpoint
    const productsResponse = await page.request.get('/api/products')
    expect(productsResponse.status()).toBe(200)
  })

  test('authentication flow still works end-to-end', async ({ page }) => {
    // Register new user
    await page.goto('/register')
    await page.fill('input[name="name"]', 'Regression Test User')
    await page.fill('input[name="email"]', 'regression@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.fill('input[name="confirmPassword"]', 'password123')
    await page.click('button[type="submit"]')
    
    // Login with new user
    await page.goto('/login')
    await page.fill('input[name="email"]', 'regression@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    
    // Should be logged in
    await expect(page).toHaveURL('/dashboard')
    await expect(page.locator('text=Welcome, Regression Test User')).toBeVisible()
    
    // Logout should work
    await page.click('text=Logout')
    await expect(page).toHaveURL('/')
  })

  test('data persistence still works', async ({ page }) => {
    // Login
    await page.goto('/login')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    
    // Update profile
    await page.goto('/profile')
    await page.fill('input[name="firstName"]', 'Updated Name')
    await page.click('button[data-testid="save-profile"]')
    
    // Refresh page and check data persisted
    await page.reload()
    await expect(page.locator('input[name="firstName"]')).toHaveValue('Updated Name')
  })

  test('error handling still works correctly', async ({ page }) => {
    // Test 404 page
    await page.goto('/non-existent-page')
    await expect(page.locator('h1')).toContainText('404')
    
    // Test server error handling
    await page.goto('/api/error')
    await expect(page.locator('text=Something went wrong')).toBeVisible()
  })

  test('performance metrics are still acceptable', async ({ page }) => {
    const startTime = Date.now()
    await page.goto('/')
    const loadTime = Date.now() - startTime
    
    // Page should load within 3 seconds
    expect(loadTime).toBeLessThan(3000)
    
    // Check for performance metrics
    const metrics = await page.evaluate(() => {
      return {
        domContentLoaded: performance.timing.domContentLoadedEventEnd - performance.timing.navigationStart,
        loadComplete: performance.timing.loadEventEnd - performance.timing.navigationStart
      }
    })
    
    expect(metrics.domContentLoaded).toBeLessThan(2000)
    expect(metrics.loadComplete).toBeLessThan(3000)
  })

  test('accessibility features still work', async ({ page }) => {
    await page.goto('/')
    
    // Check for proper heading structure
    const headings = await page.locator('h1, h2, h3, h4, h5, h6').all()
    expect(headings.length).toBeGreaterThan(0)
    
    // Check for alt text on images
    const images = await page.locator('img').all()
    for (const img of images) {
      const alt = await img.getAttribute('alt')
      expect(alt).toBeTruthy()
    }
    
    // Check for proper form labels
    const inputs = await page.locator('input').all()
    for (const input of inputs) {
      const id = await input.getAttribute('id')
      if (id) {
        const label = await page.locator(`label[for="${id}"]`).count()
        expect(label).toBeGreaterThan(0)
      }
    }
  })
})
