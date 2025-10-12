import { test, expect } from '@playwright/test'

test.describe('Navigation E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('homepage loads correctly', async ({ page }) => {
    await expect(page).toHaveTitle(/Next.js App/)
    await expect(page.locator('h1')).toBeVisible()
  })

  test('navigation menu works', async ({ page }) => {
    // Test navigation links
    await page.click('text=About')
    await expect(page).toHaveURL('/about')
    
    await page.click('text=Contact')
    await expect(page).toHaveURL('/contact')
    
    await page.click('text=Home')
    await expect(page).toHaveURL('/')
  })

  test('responsive navigation works on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    
    // Check if mobile menu button is visible
    await expect(page.locator('[data-testid="mobile-menu-button"]')).toBeVisible()
    
    // Click mobile menu button
    await page.click('[data-testid="mobile-menu-button"]')
    
    // Check if mobile menu is open
    await expect(page.locator('[data-testid="mobile-menu"]')).toBeVisible()
  })

  test('breadcrumb navigation works', async ({ page }) => {
    await page.goto('/products/category/item')
    
    // Check breadcrumb links
    await expect(page.locator('[data-testid="breadcrumb-home"]')).toBeVisible()
    await expect(page.locator('[data-testid="breadcrumb-products"]')).toBeVisible()
    await expect(page.locator('[data-testid="breadcrumb-category"]')).toBeVisible()
    
    // Click breadcrumb link
    await page.click('[data-testid="breadcrumb-products"]')
    await expect(page).toHaveURL('/products')
  })

  test('back button works correctly', async ({ page }) => {
    await page.goto('/about')
    await page.goto('/contact')
    
    // Use browser back button
    await page.goBack()
    await expect(page).toHaveURL('/about')
    
    await page.goBack()
    await expect(page).toHaveURL('/')
  })

  test('external links open in new tab', async ({ page }) => {
    const [newPage] = await Promise.all([
      page.waitForEvent('popup'),
      page.click('a[href^="http"]')
    ])
    
    await expect(newPage).toBeDefined()
    await newPage.close()
  })

  test('404 page works correctly', async ({ page }) => {
    await page.goto('/non-existent-page')
    await expect(page.locator('h1')).toContainText('404')
    await expect(page.locator('text=Page Not Found')).toBeVisible()
  })
})
