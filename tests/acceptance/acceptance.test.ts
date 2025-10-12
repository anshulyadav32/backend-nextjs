import { test, expect } from '@playwright/test'

test.describe('Acceptance Tests - User Stories', () => {
  test('As a new user, I can register and access the application', async ({ page }) => {
    // Given I am a new user
    await page.goto('/register')
    
    // When I fill out the registration form
    await page.fill('input[name="name"]', 'New User')
    await page.fill('input[name="email"]', 'newuser@example.com')
    await page.fill('input[name="password"]', 'SecurePass123!')
    await page.fill('input[name="confirmPassword"]', 'SecurePass123!')
    await page.check('input[name="terms"]')
    
    // And I submit the form
    await page.click('button[type="submit"]')
    
    // Then I should see a success message
    await expect(page.locator('text=Registration successful')).toBeVisible()
    
    // And I should be able to login
    await page.goto('/login')
    await page.fill('input[name="email"]', 'newuser@example.com')
    await page.fill('input[name="password"]', 'SecurePass123!')
    await page.click('button[type="submit"]')
    
    // And I should be redirected to the dashboard
    await expect(page).toHaveURL('/dashboard')
    await expect(page.locator('text=Welcome, New User')).toBeVisible()
  })

  test('As a registered user, I can login and access my dashboard', async ({ page }) => {
    // Given I am a registered user
    await page.goto('/login')
    
    // When I enter my credentials
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    
    // And I click login
    await page.click('button[type="submit"]')
    
    // Then I should be logged in
    await expect(page).toHaveURL('/dashboard')
    
    // And I should see my dashboard
    await expect(page.locator('h1')).toContainText('Dashboard')
    await expect(page.locator('[data-testid="user-menu"]')).toBeVisible()
  })

  test('As a user, I can browse and search for products', async ({ page }) => {
    // Given I am on the products page
    await page.goto('/products')
    
    // When I view the product catalog
    await expect(page.locator('[data-testid="product-grid"]')).toBeVisible()
    
    // And I search for a specific product
    await page.fill('input[data-testid="search-input"]', 'laptop')
    await page.click('button[data-testid="search-button"]')
    
    // Then I should see relevant results
    await expect(page.locator('[data-testid="search-results"]')).toBeVisible()
    await expect(page.locator('[data-testid="product-card"]')).toHaveCount({ min: 1 })
    
    // And I can filter by category
    await page.click('[data-testid="category-filter"]')
    await page.check('input[value="electronics"]')
    await page.click('button[data-testid="apply-filters"]')
    
    // Then I should see filtered results
    await expect(page.locator('[data-testid="product-card"]')).toHaveCount({ min: 1 })
  })

  test('As a user, I can add products to my cart and checkout', async ({ page }) => {
    // Given I am logged in
    await page.goto('/login')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    
    // And I am browsing products
    await page.goto('/products')
    
    // When I add a product to my cart
    await page.click('[data-testid="product-card"]:first-child')
    await page.click('button[data-testid="add-to-cart"]')
    
    // Then I should see it in my cart
    await expect(page.locator('text=Added to cart')).toBeVisible()
    
    // And I can view my cart
    await page.click('[data-testid="cart-icon"]')
    await expect(page.locator('[data-testid="cart-items"]')).toBeVisible()
    
    // And I can proceed to checkout
    await page.click('button[data-testid="checkout"]')
    await expect(page).toHaveURL('/checkout')
    
    // And I can complete the purchase
    await page.fill('input[name="firstName"]', 'John')
    await page.fill('input[name="lastName"]', 'Doe')
    await page.fill('input[name="address"]', '123 Main St')
    await page.fill('input[name="city"]', 'Anytown')
    await page.selectOption('select[name="state"]', 'CA')
    await page.fill('input[name="zipCode"]', '12345')
    
    await page.fill('input[name="cardNumber"]', '4111111111111111')
    await page.fill('input[name="expiryDate"]', '12/25')
    await page.fill('input[name="cvv"]', '123')
    
    await page.click('button[data-testid="place-order"]')
    
    // Then I should see order confirmation
    await expect(page.locator('text=Order confirmed')).toBeVisible()
    await expect(page).toHaveURL('/order-confirmation')
  })

  test('As a user, I can update my profile information', async ({ page }) => {
    // Given I am logged in
    await page.goto('/login')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    
    // And I am on my profile page
    await page.goto('/profile')
    
    // When I update my information
    await page.fill('input[name="firstName"]', 'Updated Name')
    await page.fill('input[name="lastName"]', 'Updated Last')
    await page.fill('input[name="phone"]', '+1-555-123-4567')
    
    // And I save the changes
    await page.click('button[data-testid="save-profile"]')
    
    // Then I should see a success message
    await expect(page.locator('text=Profile updated successfully')).toBeVisible()
    
    // And the changes should be persisted
    await page.reload()
    await expect(page.locator('input[name="firstName"]')).toHaveValue('Updated Name')
    await expect(page.locator('input[name="lastName"]')).toHaveValue('Updated Last')
  })

  test('As a user, I can reset my password when I forget it', async ({ page }) => {
    // Given I am on the forgot password page
    await page.goto('/forgot-password')
    
    // When I enter my email
    await page.fill('input[name="email"]', 'test@example.com')
    
    // And I submit the form
    await page.click('button[type="submit"]')
    
    // Then I should see a confirmation message
    await expect(page.locator('text=Password reset link sent')).toBeVisible()
    
    // And I should receive an email (simulated)
    await page.goto('/reset-password?token=mock-token')
    
    // When I set a new password
    await page.fill('input[name="password"]', 'NewSecurePass123!')
    await page.fill('input[name="confirmPassword"]', 'NewSecurePass123!')
    await page.click('button[type="submit"]')
    
    // Then I should be able to login with the new password
    await page.goto('/login')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'NewSecurePass123!')
    await page.click('button[type="submit"]')
    
    // And I should be logged in
    await expect(page).toHaveURL('/dashboard')
  })

  test('As a user, I can contact support when I need help', async ({ page }) => {
    // Given I am on the contact page
    await page.goto('/contact')
    
    // When I fill out the contact form
    await page.fill('input[name="name"]', 'John Doe')
    await page.fill('input[name="email"]', 'john@example.com')
    await page.selectOption('select[name="subject"]', 'support')
    await page.fill('textarea[name="message"]', 'I need help with my account')
    
    // And I submit the form
    await page.click('button[type="submit"]')
    
    // Then I should see a confirmation message
    await expect(page.locator('text=Message sent successfully')).toBeVisible()
    
    // And I should receive a confirmation email (simulated)
    await expect(page.locator('text=Check your email for confirmation')).toBeVisible()
  })

  test('As a user, I can logout and my session is properly cleared', async ({ page }) => {
    // Given I am logged in
    await page.goto('/login')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    
    // And I am on the dashboard
    await expect(page).toHaveURL('/dashboard')
    
    // When I click logout
    await page.click('text=Logout')
    
    // Then I should be redirected to the home page
    await expect(page).toHaveURL('/')
    
    // And I should not be able to access protected routes
    await page.goto('/dashboard')
    await expect(page).toHaveURL('/login')
    
    // And my session should be cleared
    const cookies = await page.context().cookies()
    const sessionCookie = cookies.find(c => c.name === 'session')
    expect(sessionCookie).toBeUndefined()
  })
})
