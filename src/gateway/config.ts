/**
 * Gateway Configuration
 */

export interface GatewayConfig {
  port: number;
  host: string;
  cors: {
    origin: string[];
    credentials: boolean;
  };
  rateLimit: {
    windowMs: number;
    max: number;
    skipSuccessfulRequests: boolean;
  };
  security: {
    jwtSecret: string;
    refreshSecret: string;
    bcryptRounds: number;
  };
  services: {
    auth: {
      baseUrl: string;
      timeout: number;
    };
    user: {
      baseUrl: string;
      timeout: number;
    };
    email: {
      baseUrl: string;
      timeout: number;
    };
  };
  loadBalancer: {
    enabled: boolean;
    strategy: 'round-robin' | 'weighted' | 'least-connections';
    healthCheckInterval: number;
  };
  circuitBreaker: {
    enabled: boolean;
    failureThreshold: number;
    timeout: number;
    successThreshold: number;
  };
  logging: {
    enabled: boolean;
    level: string;
    maxLogs: number;
  };
}

/**
 * Parse comma-separated environment variable
 */
function parseCommaSeparated(value: string | undefined, defaultValue: string[]): string[] {
  if (!value) return defaultValue;
  return value.split(',').map(item => item.trim());
}

/**
 * Parse number with fallback
 */
function parseNumber(value: string | undefined, defaultValue: number): number {
  if (!value) return defaultValue;
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? NaN : parsed;
}

/**
 * Parse boolean with fallback
 */
function parseBoolean(value: string | undefined, defaultValue: boolean): boolean {
  if (!value) return defaultValue;
  return value.toLowerCase() === 'true';
}

/**
 * Gateway configuration
 */
export const gatewayConfig: GatewayConfig = {
  // Server configuration
  port: parseNumber(process.env.GATEWAY_PORT, 3000),
  host: process.env.GATEWAY_HOST || 'localhost',

  // CORS configuration
  cors: {
    origin: parseCommaSeparated(process.env.CORS_ORIGIN, [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:19006',
      'http://localhost:8080'
    ]),
    credentials: parseBoolean(process.env.CORS_CREDENTIALS, true)
  },

  // Rate limiting configuration
  rateLimit: {
    windowMs: parseNumber(process.env.RATE_LIMIT_WINDOW_MS, 900000), // 15 minutes
    max: parseNumber(process.env.RATE_LIMIT_MAX_REQUESTS, 100),
    skipSuccessfulRequests: parseBoolean(process.env.RATE_LIMIT_SKIP_SUCCESSFUL, false)
  },

  // Security configuration
  security: {
    jwtSecret: process.env.JWT_ACCESS_SECRET || 'fallback-secret',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'fallback-refresh-secret',
    bcryptRounds: parseNumber(process.env.BCRYPT_ROUNDS, 12)
  },

  // Service configuration
  services: {
    auth: {
      baseUrl: process.env.AUTH_SERVICE_URL || 'http://localhost:3000/api/auth',
      timeout: parseNumber(process.env.AUTH_SERVICE_TIMEOUT, 10000)
    },
    user: {
      baseUrl: process.env.USER_SERVICE_URL || 'http://localhost:3000/api/account',
      timeout: parseNumber(process.env.USER_SERVICE_TIMEOUT, 10000)
    },
    email: {
      baseUrl: process.env.EMAIL_SERVICE_URL || 'http://localhost:3000/api/email',
      timeout: parseNumber(process.env.EMAIL_SERVICE_TIMEOUT, 15000)
    }
  },

  // Load balancer configuration
  loadBalancer: {
    enabled: parseBoolean(process.env.LOAD_BALANCER_ENABLED, true),
    strategy: (process.env.LOAD_BALANCER_STRATEGY as 'round-robin' | 'weighted' | 'least-connections') || 'round-robin',
    healthCheckInterval: parseNumber(process.env.HEALTH_CHECK_INTERVAL, 30000)
  },

  // Circuit breaker configuration
  circuitBreaker: {
    enabled: parseBoolean(process.env.CIRCUIT_BREAKER_ENABLED, true),
    failureThreshold: parseNumber(process.env.CIRCUIT_BREAKER_FAILURE_THRESHOLD, 5),
    timeout: parseNumber(process.env.CIRCUIT_BREAKER_TIMEOUT, 60000),
    successThreshold: parseNumber(process.env.CIRCUIT_BREAKER_SUCCESS_THRESHOLD, 3)
  },

  // Logging configuration
  logging: {
    enabled: parseBoolean(process.env.LOGGING_ENABLED, true),
    level: process.env.LOG_LEVEL || 'info',
    maxLogs: parseNumber(process.env.MAX_LOGS, 1000)
  }
};

export default gatewayConfig;