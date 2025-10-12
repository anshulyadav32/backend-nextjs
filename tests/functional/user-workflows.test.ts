import { test, expect } from '@playwright/test'

test.describe('User Workflow Functional Tests', () => {
  test('complete user registration and login workflow', async ({ page }) => {
    // Step 1: Navigate to registration
    await page.goto('/register')
    await expect(page.locator('h1')).toContainText('Register')

    // Step 2: Fill registration form
    await page.fill('input[name="name"]', 'John Doe')
    await page.fill('input[name="email"]', 'john.doe@example.com')
    await page.fill('input[name="password"]', 'SecurePass123!')
    await page.fill('input[name="confirmPassword"]', 'SecurePass123!')
    await page.check('input[name="terms"]')

    // Step 3: Submit registration
    await page.click('button[type="submit"]')
    await expect(page.locator('text=Registration successful')).toBeVisible()

    // Step 4: Navigate to login
    await page.goto('/login')
    await page.fill('input[name="email"]', 'john.doe@example.com')
    await page.fill('input[name="password"]', 'SecurePass123!')

    // Step 5: Login
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL('/dashboard')
    await expect(page.locator('text=Welcome, John')).toBeVisible()
  })

  test('complete product purchase workflow', async ({ page }) => {
    // Login first
    await page.goto('/login')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')

    // Step 1: Browse products
    await page.goto('/products')
    await expect(page.locator('[data-testid="product-grid"]')).toBeVisible()

    // Step 2: Add product to cart
    await page.click('[data-testid="product-card"]:first-child')
    await page.click('button[data-testid="add-to-cart"]')
    await expect(page.locator('text=Added to cart')).toBeVisible()

    // Step 3: View cart
    await page.click('[data-testid="cart-icon"]')
    await expect(page.locator('[data-testid="cart-items"]')).toBeVisible()

    // Step 4: Proceed to checkout
    await page.click('button[data-testid="checkout"]')
    await expect(page).toHaveURL('/checkout')

    // Step 5: Fill shipping information
    await page.fill('input[name="firstName"]', 'John')
    await page.fill('input[name="lastName"]', 'Doe')
    await page.fill('input[name="address"]', '123 Main St')
    await page.fill('input[name="city"]', 'Anytown')
    await page.selectOption('select[name="state"]', 'CA')
    await page.fill('input[name="zipCode"]', '12345')

    // Step 6: Fill payment information
    await page.fill('input[name="cardNumber"]', '4111111111111111')
    await page.fill('input[name="expiryDate"]', '12/25')
    await page.fill('input[name="cvv"]', '123')

    // Step 7: Complete purchase
    await page.click('button[data-testid="place-order"]')
    await expect(page.locator('text=Order confirmed')).toBeVisible()
    await expect(page).toHaveURL('/order-confirmation')
  })

  test('complete profile update workflow', async ({ page }) => {
    // Login first
    await page.goto('/login')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')

    // Step 1: Navigate to profile
    await page.goto('/profile')
    await expect(page.locator('h1')).toContainText('Profile')

    // Step 2: Update personal information
    await page.fill('input[name="firstName"]', 'Jane')
    await page.fill('input[name="lastName"]', 'Smith')
    await page.fill('input[name="phone"]', '+1-555-123-4567')

    // Step 3: Update address
    await page.fill('input[name="address"]', '456 Oak Ave')
    await page.fill('input[name="city"]', 'Springfield')
    await page.selectOption('select[name="state"]', 'IL')
    await page.fill('input[name="zipCode"]', '62701')

    // Step 4: Save changes
    await page.click('button[data-testid="save-profile"]')
    await expect(page.locator('text=Profile updated')).toBeVisible()

    // Step 5: Verify changes
    await page.reload()
    await expect(page.locator('input[name="firstName"]')).toHaveValue('Jane')
    await expect(page.locator('input[name="lastName"]')).toHaveValue('Smith')
  })

  test('complete password reset workflow', async ({ page }) => {
    // Step 1: Navigate to forgot password
    await page.goto('/forgot-password')
    await expect(page.locator('h1')).toContainText('Reset Password')

    // Step 2: Enter email
    await page.fill('input[name="email"]', 'test@example.com')
    await page.click('button[type="submit"]')
    await expect(page.locator('text=Reset link sent')).toBeVisible()

    // Step 3: Check email (simulated)
    await page.goto('/reset-password?token=mock-token')
    await expect(page.locator('h1')).toContainText('Set New Password')

    // Step 4: Set new password
    await page.fill('input[name="password"]', 'NewSecurePass123!')
    await page.fill('input[name="confirmPassword"]', 'NewSecurePass123!')
    await page.click('button[type="submit"]')

    // Step 5: Login with new password
    await page.goto('/login')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'NewSecurePass123!')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL('/dashboard')
  })

  test('complete search and filter workflow', async ({ page }) => {
    // Step 1: Navigate to products
    await page.goto('/products')
    await expect(page.locator('[data-testid="product-grid"]')).toBeVisible()

    // Step 2: Search for products
    await page.fill('input[data-testid="search-input"]', 'laptop')
    await page.click('button[data-testid="search-button"]')
    await expect(page.locator('[data-testid="search-results"]')).toBeVisible()

    // Step 3: Apply filters
    await page.click('[data-testid="filter-brand"]')
    await page.check('input[value="apple"]')
    await page.fill('input[data-testid="price-min"]', '500')
    await page.fill('input[data-testid="price-max"]', '2000')
    await page.click('button[data-testid="apply-filters"]')

    // Step 4: Verify filtered results
    await expect(page.locator('[data-testid="product-card"]')).toHaveCount({ min: 1 })
    await expect(page.locator('text=Apple')).toBeVisible()

    // Step 5: Clear filters
    await page.click('button[data-testid="clear-filters"]')
    await expect(page.locator('[data-testid="product-grid"]')).toBeVisible()
  })
})
