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
}

export const gatewayConfig: GatewayConfig = {
  port: parseInt(process.env.GATEWAY_PORT || '3000'),
  host: process.env.GATEWAY_HOST || 'localhost',
  cors: {
    origin: process.env.CORS_ORIGIN?.split(',') || [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:19006',
      'http://localhost:8080'
    ],
    credentials: true
  },
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
    skipSuccessfulRequests: false
  },
  security: {
    jwtSecret: process.env.JWT_ACCESS_SECRET || 'fallback-secret',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'fallback-refresh-secret',
    bcryptRounds: 12
  },
  services: {
    auth: {
      baseUrl: process.env.AUTH_SERVICE_URL || 'http://localhost:3000/api/auth',
      timeout: 10000
    },
    user: {
      baseUrl: process.env.USER_SERVICE_URL || 'http://localhost:3000/api/account',
      timeout: 10000
    },
    email: {
      baseUrl: process.env.EMAIL_SERVICE_URL || 'http://localhost:3000/api/email',
      timeout: 15000
    }
  }
};
