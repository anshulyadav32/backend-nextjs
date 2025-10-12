// Regression testing configuration
export const regressionTests = {
  // Critical user flows to test
  criticalFlows: [
    {
      name: 'User Registration and Login',
      steps: [
        'Navigate to /register',
        'Fill registration form',
        'Submit form',
        'Navigate to /login',
        'Enter credentials',
        'Submit login',
        'Verify dashboard access'
      ]
    },
    {
      name: 'Product Purchase Flow',
      steps: [
        'Login to application',
        'Navigate to /products',
        'Add product to cart',
        'Proceed to checkout',
        'Fill shipping information',
        'Fill payment information',
        'Complete purchase',
        'Verify order confirmation'
      ]
    },
    {
      name: 'Profile Management',
      steps: [
        'Login to application',
        'Navigate to /profile',
        'Update personal information',
        'Save changes',
        'Verify data persistence'
      ]
    }
  ],

  // API endpoints to test
  apiEndpoints: [
    { method: 'GET', url: '/api/health', expectedStatus: 200 },
    { method: 'GET', url: '/api/users', expectedStatus: 200 },
    { method: 'GET', url: '/api/products', expectedStatus: 200 },
    { method: 'POST', url: '/api/auth/login', expectedStatus: 200 },
    { method: 'POST', url: '/api/auth/logout', expectedStatus: 200 }
  ],

  // Performance thresholds
  performanceThresholds: {
    pageLoadTime: 3000, // 3 seconds
    apiResponseTime: 1000, // 1 second
    domContentLoaded: 2000, // 2 seconds
    firstContentfulPaint: 1500, // 1.5 seconds
    largestContentfulPaint: 2500, // 2.5 seconds
    cumulativeLayoutShift: 0.1,
    totalBlockingTime: 300 // 300ms
  },

  // Accessibility checks
  accessibilityChecks: [
    'heading structure',
    'alt text on images',
    'form labels',
    'color contrast',
    'keyboard navigation',
    'screen reader compatibility'
  ],

  // Browser compatibility
  browsers: [
    'chrome',
    'firefox',
    'safari',
    'edge'
  ],

  // Device compatibility
  devices: [
    { name: 'Desktop', width: 1920, height: 1080 },
    { name: 'Tablet', width: 768, height: 1024 },
    { name: 'Mobile', width: 375, height: 667 }
  ],

  // Data integrity checks
  dataIntegrityChecks: [
    'user profile data persistence',
    'cart data persistence',
    'session data persistence',
    'form data validation',
    'database consistency'
  ]
}

export default regressionTests
