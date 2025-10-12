# Testing Guide

This document provides comprehensive guidance on testing the React Native Backend, including testing strategies, best practices, and implementation details.

## 🧪 Testing Philosophy

### Testing Pyramid

Our testing strategy follows the testing pyramid approach:

```
        /\
       /  \
      / E2E \     <- Few, slow, expensive
     /______\
    /        \
   /Integration\ <- Some, medium speed, medium cost
  /____________\
 /              \
/   Unit Tests   \ <- Many, fast, cheap
/________________\
```

#### Unit Tests (70%)
- **Fast execution** (< 100ms per test)
- **Isolated testing** of individual functions
- **High coverage** (80%+ code coverage)
- **Mock external dependencies**

#### Integration Tests (20%)
- **API endpoint testing**
- **Database integration**
- **Service communication**
- **Middleware testing**

#### End-to-End Tests (10%)
- **Complete user workflows**
- **Cross-service integration**
- **Performance testing**
- **Security testing**

## 🏗️ Test Structure

### Directory Organization

```
src/__tests__/
├── setup.ts                 # Test configuration
├── fixtures/                # Test data and factories
│   ├── users.ts
│   ├── emails.ts
│   └── index.ts
├── lib/                     # Unit tests for libraries
│   ├── auth/
│   │   └── advanced.test.ts
│   ├── jwt.test.ts
│   └── password.test.ts
├── middleware/              # Middleware tests
│   ├── auth.test.ts
│   └── rateLimit.test.ts
├── api/                     # API endpoint tests
│   ├── auth/
│   │   └── login/
│   │       └── password.test.ts
│   └── route.test.ts
├── gateway/                 # Gateway tests
│   ├── server.test.ts
│   └── config.test.ts
└── integration/             # Integration tests
    ├── auth-flow.test.ts
    └── user-management.test.ts
```

### Test Configuration

#### Jest Configuration
```json
{
  "preset": "ts-jest",
  "testEnvironment": "node",
  "setupFilesAfterEnv": ["<rootDir>/src/__tests__/setup.ts"],
  "testMatch": ["**/__tests__/**/*.test.ts"],
  "collectCoverageFrom": [
    "src/**/*.{ts,tsx}",
    "!src/**/*.d.ts",
    "!src/__tests__/**/*"
  ],
  "coverageThreshold": {
    "global": {
      "branches": 80,
      "functions": 80,
      "lines": 80,
      "statements": 80
    }
  }
}
```

#### Test Setup
```typescript
// src/__tests__/setup.ts
import { jest } from '@jest/globals';

// Mock environment variables
process.env.JWT_ACCESS_SECRET = 'test-access-secret';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test_db';

// Mock external dependencies
jest.mock('@/lib/db');
jest.mock('@/lib/cache');
jest.mock('@/lib/email');

// Global test timeout
jest.setTimeout(10000);

// Clean up after each test
afterEach(() => {
  jest.clearAllMocks();
});
```

## 🔧 Testing Utilities

### Test Fixtures

#### User Factory
```typescript
// src/__tests__/fixtures/users.ts
export const createTestUser = (overrides = {}) => ({
  id: 'test-user-id',
  primaryEmail: 'test@example.com',
  firstName: 'Test',
  lastName: 'User',
  role: 'user',
  isEmailVerified: true,
  is2FAEnabled: false,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides
});

export const createTestUserWithPassword = (overrides = {}) => ({
  ...createTestUser(overrides),
  passwords: {
    id: 'password-id',
    passwordHash: 'hashed-password',
    createdAt: new Date(),
    updatedAt: new Date()
  }
});
```

#### Email Factory
```typescript
// src/__tests__/fixtures/emails.ts
export const createTestEmail = (overrides = {}) => ({
  id: 'email-id',
  userId: 'test-user-id',
  email: 'test@example.com',
  isVerified: true,
  isPrimary: true,
  verificationToken: null,
  createdAt: new Date(),
  ...overrides
});
```

### Mock Helpers

#### Database Mocks
```typescript
// src/__tests__/helpers/database.ts
export const mockPrisma = {
  user: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  email: {
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  }
};
```

#### Cache Mocks
```typescript
// src/__tests__/helpers/cache.ts
export const mockCache = {
  get: jest.fn(),
  set: jest.fn(),
  del: jest.fn(),
  incr: jest.fn(),
  expire: jest.fn(),
};
```

## 📝 Writing Tests

### Unit Tests

#### Function Testing
```typescript
// src/__tests__/lib/password.test.ts
import { describe, it, expect } from '@jest/globals';
import { hashPassword, verifyPassword, validatePasswordStrength } from '@/lib/password';

describe('Password Library', () => {
  describe('hashPassword', () => {
    it('should hash a password', async () => {
      const password = 'TestPassword123!';
      const hashed = await hashPassword(password);
      
      expect(hashed).toBeDefined();
      expect(typeof hashed).toBe('string');
      expect(hashed).not.toBe(password);
    });

    it('should produce different hashes for the same password', async () => {
      const password = 'TestPassword123!';
      const hash1 = await hashPassword(password);
      const hash2 = await hashPassword(password);
      
      expect(hash1).not.toBe(hash2);
    });
  });

  describe('verifyPassword', () => {
    it('should verify correct password', async () => {
      const password = 'TestPassword123!';
      const hashed = await hashPassword(password);
      const isValid = await verifyPassword(password, hashed);
      
      expect(isValid).toBe(true);
    });

    it('should reject incorrect password', async () => {
      const password = 'TestPassword123!';
      const hashed = await hashPassword(password);
      const isValid = await verifyPassword('wrongpassword', hashed);
      
      expect(isValid).toBe(false);
    });
  });
});
```

#### Class Testing
```typescript
// src/__tests__/lib/auth/advanced.test.ts
import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { AdvancedAuth } from '@/lib/auth/advanced';

describe('AdvancedAuth', () => {
  let auth: AdvancedAuth;

  beforeEach(() => {
    auth = AdvancedAuth.getInstance();
    jest.clearAllMocks();
  });

  describe('generateTokenPair', () => {
    it('should generate access and refresh tokens', async () => {
      const user = createTestUser();
      const tokenPair = await auth.generateTokenPair(user);
      
      expect(tokenPair).toHaveProperty('accessToken');
      expect(tokenPair).toHaveProperty('refreshToken');
      expect(tokenPair).toHaveProperty('expiresIn');
    });
  });
});
```

### Integration Tests

#### API Endpoint Testing
```typescript
// src/__tests__/api/auth/login/password.test.ts
import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { NextRequest } from 'next/server';
import { POST } from '@/app/api/auth/login/password/route';

describe('POST /api/auth/login/password', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should login with valid credentials', async () => {
    // Setup mocks
    const mockPrisma = prisma as jest.Mocked<typeof prisma>;
    const mockVerifyPassword = verifyPassword as jest.MockedFunction<typeof verifyPassword>;
    
    mockPrisma.email.findUnique.mockResolvedValue(mockEmailRecord as any);
    mockVerifyPassword.mockResolvedValue(true);

    const request = new NextRequest('http://localhost:3000/api/auth/login/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'test@example.com',
        password: 'password123'
      })
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toHaveProperty('accessToken');
    expect(data).toHaveProperty('user');
  });
});
```

#### Database Integration Testing
```typescript
// src/__tests__/integration/auth-flow.test.ts
import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { prisma } from '@/lib/db';

describe('Authentication Flow Integration', () => {
  beforeAll(async () => {
    // Setup test database
    await prisma.$connect();
  });

  afterAll(async () => {
    // Cleanup test database
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  it('should complete full registration flow', async () => {
    // Test user registration
    const user = await prisma.user.create({
      data: {
        id: 'test-user-id',
        primaryEmail: 'test@example.com',
        firstName: 'Test',
        lastName: 'User'
      }
    });

    expect(user).toBeDefined();
    expect(user.primaryEmail).toBe('test@example.com');

    // Test email creation
    const email = await prisma.email.create({
      data: {
        userId: user.id,
        email: 'test@example.com',
        isPrimary: true
      }
    });

    expect(email).toBeDefined();
    expect(email.userId).toBe(user.id);
  });
});
```

### End-to-End Tests

#### User Workflow Testing
```typescript
// src/__tests__/e2e/user-registration.test.ts
import { describe, it, expect } from '@jest/globals';
import { BackendAPI } from '@/__tests__/helpers/api-client';

describe('User Registration E2E', () => {
  it('should complete full user registration flow', async () => {
    const api = new BackendAPI('http://localhost:3000/api');

    // 1. Register user
    const registrationResponse = await api.auth.register({
      email: 'newuser@example.com',
      password: 'SecurePassword123!',
      firstName: 'New',
      lastName: 'User'
    });

    expect(registrationResponse.status).toBe(201);
    expect(registrationResponse.data.user.email).toBe('newuser@example.com');

    // 2. Verify email (mock email service)
    const verificationResponse = await api.auth.verifyEmail({
      token: 'mock-verification-token'
    });

    expect(verificationResponse.status).toBe(200);

    // 3. Login with verified account
    const loginResponse = await api.auth.login({
      email: 'newuser@example.com',
      password: 'SecurePassword123!'
    });

    expect(loginResponse.status).toBe(200);
    expect(loginResponse.data.accessToken).toBeDefined();
  });
});
```

## 🎯 Testing Best Practices

### Test Organization

#### Arrange-Act-Assert Pattern
```typescript
it('should authenticate user with valid credentials', async () => {
  // Arrange
  const email = 'test@example.com';
  const password = 'password123';
  const mockUser = createTestUser({ email });
  mockPrisma.email.findUnique.mockResolvedValue(mockUser as any);
  mockVerifyPassword.mockResolvedValue(true);

  // Act
  const response = await POST(createLoginRequest(email, password));

  // Assert
  expect(response.status).toBe(200);
  expect(await response.json()).toHaveProperty('accessToken');
});
```

#### Descriptive Test Names
```typescript
// Good
it('should return 401 when user provides invalid password')

// Bad
it('should handle invalid password')
```

#### Single Responsibility
```typescript
// Good - Each test focuses on one scenario
it('should return 401 for invalid email')
it('should return 401 for invalid password')
it('should return 401 for unverified email')

// Bad - Testing multiple scenarios
it('should handle various authentication failures')
```

### Mock Management

#### Mock External Dependencies
```typescript
// Mock database
jest.mock('@/lib/db', () => ({
  prisma: {
    user: { findUnique: jest.fn() },
    email: { findUnique: jest.fn() }
  }
}));

// Mock external services
jest.mock('@/lib/email', () => ({
  sendEmail: jest.fn()
}));
```

#### Reset Mocks Between Tests
```typescript
beforeEach(() => {
  jest.clearAllMocks();
});
```

### Test Data Management

#### Use Factories for Test Data
```typescript
// Good
const user = createTestUser({ email: 'test@example.com' });

// Bad
const user = {
  id: 'test-id',
  email: 'test@example.com',
  firstName: 'Test',
  // ... many more fields
};
```

#### Isolate Test Data
```typescript
beforeEach(async () => {
  // Clean up test data
  await prisma.user.deleteMany();
});
```

## 📊 Coverage Goals

### Coverage Targets

#### Minimum Coverage
- **Statements**: 80%
- **Branches**: 80%
- **Functions**: 80%
- **Lines**: 80%

#### Critical Path Coverage
- **Authentication**: 95%
- **Authorization**: 95%
- **Data Validation**: 90%
- **Error Handling**: 85%

### Coverage Reports

#### Generate Coverage Report
```bash
npm run test:coverage
```

#### Coverage Configuration
```json
{
  "collectCoverageFrom": [
    "src/**/*.{ts,tsx}",
    "!src/**/*.d.ts",
    "!src/__tests__/**/*",
    "!src/**/*.test.ts"
  ],
  "coverageThreshold": {
    "global": {
      "branches": 80,
      "functions": 80,
      "lines": 80,
      "statements": 80
    },
    "./src/lib/auth/": {
      "branches": 90,
      "functions": 90,
      "lines": 90,
      "statements": 90
    }
  }
}
```

## 🚀 Running Tests

### Test Commands

#### Development
```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

#### CI/CD
```bash
# Run tests in CI mode
npm run test:ci

# Run specific test suites
npm test -- --testPathPattern=auth
npm test -- --testPathPattern=api
```

### Test Scripts

#### Package.json Scripts
```json
{
  "scripts": {
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "test:ci": "jest --ci --coverage --watchAll=false",
    "test:debug": "jest --detectOpenHandles --forceExit"
  }
}
```

## 🔍 Debugging Tests

### Debug Configuration

#### VS Code Debug Configuration
```json
{
  "type": "node",
  "request": "launch",
  "name": "Debug Tests",
  "program": "${workspaceFolder}/node_modules/.bin/jest",
  "args": ["--runInBand", "--detectOpenHandles"],
  "console": "integratedTerminal",
  "internalConsoleOptions": "neverOpen"
}
```

#### Debug Specific Tests
```bash
# Debug specific test file
npm test -- --testPathPattern=auth.test.ts --detectOpenHandles

# Debug with verbose output
npm test -- --verbose --detectOpenHandles
```

### Common Issues

#### Async/Await Issues
```typescript
// Good
it('should handle async operation', async () => {
  const result = await asyncFunction();
  expect(result).toBeDefined();
});

// Bad
it('should handle async operation', () => {
  asyncFunction().then(result => {
    expect(result).toBeDefined();
  });
});
```

#### Mock Issues
```typescript
// Good - Clear mock setup
beforeEach(() => {
  jest.clearAllMocks();
  mockPrisma.user.findUnique.mockResolvedValue(mockUser);
});

// Bad - Unclear mock state
it('should work', () => {
  // Mock setup mixed with test logic
});
```

## 📈 Performance Testing

### Load Testing

#### API Load Testing
```typescript
// src/__tests__/performance/api-load.test.ts
import { describe, it, expect } from '@jest/globals';
import { BackendAPI } from '@/__tests__/helpers/api-client';

describe('API Load Testing', () => {
  it('should handle concurrent login requests', async () => {
    const api = new BackendAPI('http://localhost:3000/api');
    const concurrentRequests = 100;
    
    const promises = Array.from({ length: concurrentRequests }, () =>
      api.auth.login({
        email: 'test@example.com',
        password: 'password123'
      })
    );

    const startTime = Date.now();
    const responses = await Promise.all(promises);
    const endTime = Date.now();

    const successCount = responses.filter(r => r.status === 200).length;
    const averageResponseTime = (endTime - startTime) / concurrentRequests;

    expect(successCount).toBe(concurrentRequests);
    expect(averageResponseTime).toBeLessThan(1000); // < 1 second
  });
});
```

### Memory Testing

#### Memory Leak Detection
```typescript
// src/__tests__/performance/memory.test.ts
import { describe, it, expect } from '@jest/globals';

describe('Memory Performance', () => {
  it('should not leak memory during repeated operations', async () => {
    const initialMemory = process.memoryUsage();
    
    // Perform repeated operations
    for (let i = 0; i < 1000; i++) {
      await performOperation();
    }
    
    const finalMemory = process.memoryUsage();
    const memoryIncrease = finalMemory.heapUsed - initialMemory.heapUsed;
    
    expect(memoryIncrease).toBeLessThan(50 * 1024 * 1024); // < 50MB
  });
});
```

## 🔒 Security Testing

### Authentication Testing

#### Token Security
```typescript
// src/__tests__/security/token-security.test.ts
import { describe, it, expect } from '@jest/globals';

describe('Token Security', () => {
  it('should not expose sensitive data in tokens', async () => {
    const token = await generateAccessToken(user);
    const decoded = jwt.decode(token);
    
    expect(decoded).not.toHaveProperty('password');
    expect(decoded).not.toHaveProperty('passwordHash');
    expect(decoded).not.toHaveProperty('twoFactorSecret');
  });

  it('should expire tokens after specified time', async () => {
    const token = await generateAccessToken(user, { expiresIn: '1s' });
    
    // Wait for token to expire
    await new Promise(resolve => setTimeout(resolve, 1100));
    
    const isValid = await verifyAccessToken(token);
    expect(isValid).toBeNull();
  });
});
```

### Input Validation Testing

#### SQL Injection Prevention
```typescript
// src/__tests__/security/sql-injection.test.ts
import { describe, it, expect } from '@jest/globals';

describe('SQL Injection Prevention', () => {
  it('should prevent SQL injection in email field', async () => {
    const maliciousEmail = "'; DROP TABLE users; --";
    
    const response = await api.auth.login({
      email: maliciousEmail,
      password: 'password123'
    });
    
    expect(response.status).toBe(400);
    expect(response.data.error).toBe('Validation Error');
  });
});
```

This comprehensive testing guide ensures robust, reliable, and maintainable tests for the React Native Backend, providing confidence in the system's functionality and performance.
