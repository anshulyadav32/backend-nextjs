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

// Clean up after each test
afterEach(() => {
  jest.clearAllMocks();
});
