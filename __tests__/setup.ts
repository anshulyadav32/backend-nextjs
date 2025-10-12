import { jest } from '@jest/globals';

// Mock environment variables
process.env.JWT_ACCESS_SECRET = 'test-access-secret';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test_db';
process.env.REDIS_URL = 'redis://localhost:6379';
process.env.NODE_ENV = 'test';

// Mock otplib
jest.mock('otplib', () => ({
  authenticator: {
    generateSecret: jest.fn(() => 'test-secret'),
    keyuri: jest.fn(() => 'otpauth://totp/test:user@example.com?secret=test-secret&issuer=API%20Gateway'),
    verify: jest.fn(() => true)
  }
}));

// Mock Prisma client - only mock if the module exists
try {
  jest.mock('@/lib/db', () => ({
    prisma: {
      user: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      email: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      password: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      passkey: {
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      refreshToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        delete: jest.fn(),
        deleteMany: jest.fn(),
      },
      auditLog: {
        create: jest.fn(),
      },
      $transaction: jest.fn(),
    },
  }));
} catch (error) {
  // Module doesn't exist yet, skip mocking
}

// Mock Redis cache - only mock if the module exists
try {
  jest.mock('@/lib/cache', () => ({
    cache: {
      get: jest.fn(),
      set: jest.fn(),
      del: jest.fn(),
      incr: jest.fn(),
      expire: jest.fn(),
    },
  }));
} catch (error) {
  // Module doesn't exist yet, skip mocking
}

// Mock Redis client - only mock if the module exists
try {
  jest.mock('@/lib/redis', () => ({
    redis: {
      get: jest.fn(),
      set: jest.fn(),
      del: jest.fn(),
      incr: jest.fn(),
      expire: jest.fn(),
    },
  }));
} catch (error) {
  // Module doesn't exist yet, skip mocking
}

// Mock email service - only mock if the module exists
try {
  jest.mock('@/lib/email', () => ({
    sendEmail: jest.fn(),
    sendVerificationEmail: jest.fn(),
    sendPasswordResetEmail: jest.fn(),
  }));
} catch (error) {
  // Module doesn't exist yet, skip mocking
}

// Mock WebAuthn - only mock if the module exists
try {
  jest.mock('@/lib/webauthn', () => ({
    generateRegistrationOptions: jest.fn(),
    verifyRegistrationResponse: jest.fn(),
    generateAuthenticationOptions: jest.fn(),
    verifyAuthenticationResponse: jest.fn(),
  }));
} catch (error) {
  // Module doesn't exist yet, skip mocking
}

// Mock Google Auth - only mock if the module exists
try {
  jest.mock('@/lib/auth/google', () => ({
    verifyGoogleToken: jest.fn(),
  }));
} catch (error) {
  // Module doesn't exist yet, skip mocking
}

// Mock Sentry - only mock if the module exists
try {
  jest.mock('@/lib/monitoring/sentry', () => ({
    captureException: jest.fn(),
    captureMessage: jest.fn(),
  }));
} catch (error) {
  // Module doesn't exist yet, skip mocking
}

// Mock logger - only mock if the module exists
try {
  jest.mock('@/lib/monitoring/logger', () => ({
    logger: {
      info: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
      debug: jest.fn(),
    },
  }));
} catch (error) {
  // Module doesn't exist yet, skip mocking
}

// Global test timeout
jest.setTimeout(10000);

// Suppress console errors during tests
const originalConsoleError = console.error;
const originalConsoleLog = console.log;

beforeAll(() => {
  // Suppress console.error for known test errors
  console.error = (...args) => {
    const message = args[0];
    if (typeof message === 'string') {
      // Only suppress known test error patterns
      if (
        message.includes('Login error:') ||
        message.includes('Database error') ||
        message.includes('Database connection failed') ||
        message.includes('2FA setup error:') ||
        message.includes('2FA verification error:') ||
        message.includes('Auth middleware error:') ||
        message.includes('Gateway error:') ||
        message.includes('Cannot read properties of undefined')
      ) {
        return; // Suppress these known test errors
      }
    }
    originalConsoleError(...args);
  };

  // Suppress console.log for request logging during tests
  console.log = (...args) => {
    const message = args[0];
    if (typeof message === 'string' && message.includes('GET http://localhost:3000')) {
      return; // Suppress request logging during tests
    }
    originalConsoleLog(...args);
  };
});

afterAll(() => {
  // Restore original console methods
  console.error = originalConsoleError;
  console.log = originalConsoleLog;
});

// Clean up after each test
afterEach(() => {
  jest.clearAllMocks();
});
