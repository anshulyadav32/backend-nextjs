# Development Guide

This guide provides comprehensive instructions for setting up and developing the React Native Backend locally.

## 🚀 Quick Start

### Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** 18.0 or higher
- **npm** 9.0 or higher
- **PostgreSQL** 14.0 or higher
- **Redis** 6.0 or higher
- **Git** 2.0 or higher

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```

4. **Configure environment variables**
   Edit `.env.local` with your local configuration:
   ```env
   # Database
   DATABASE_URL="postgresql://username:password@localhost:5432/backend_dev"
   
   # Redis
   REDIS_URL="redis://localhost:6379"
   
   # JWT Secrets
   JWT_ACCESS_SECRET="your-access-secret"
   JWT_REFRESH_SECRET="your-refresh-secret"
   
   # Email (for development)
   SMTP_HOST="localhost"
   SMTP_PORT="1025"
   SMTP_USER=""
   SMTP_PASS=""
   ```

5. **Set up the database**
   ```bash
   # Generate Prisma client
   npm run db:generate
   
   # Run database migrations
   npm run db:migrate
   
   # Seed the database (optional)
   npm run db:seed
   ```

6. **Start the development server**
   ```bash
   npm run dev
   ```

The API will be available at `http://localhost:3000/api`

## 🛠️ Development Environment

### Project Structure

```
backend/
├── src/
│   ├── app/                    # Next.js App Router
│   │   └── api/               # API routes
│   ├── gateway/               # API Gateway
│   ├── lib/                   # Shared libraries
│   ├── middleware/            # Custom middleware
│   ├── types/                 # TypeScript types
│   └── __tests__/            # Test files
├── prisma/                    # Database schema and migrations
├── docs/                      # Documentation
├── public/                    # Static assets
├── scripts/                   # Build and deployment scripts
├── .env.example              # Environment variables template
├── .env.local                # Local environment variables
├── package.json              # Dependencies and scripts
├── tsconfig.json             # TypeScript configuration
├── jest.config.js            # Jest testing configuration
└── next.config.ts            # Next.js configuration
```

### Key Directories

#### `/src/app/api/`
Contains all API route handlers organized by feature:
- `auth/` - Authentication endpoints
- `account/` - User account management
- `gateway/` - API Gateway endpoints
- `health/` - Health check endpoints

#### `/src/gateway/`
API Gateway implementation:
- `server.ts` - Main gateway server
- `config.ts` - Gateway configuration
- `middleware/` - Gateway middleware
- `routes/` - Route handlers

#### `/src/lib/`
Shared libraries and utilities:
- `auth/` - Authentication utilities
- `db.ts` - Database connection
- `cache.ts` - Cache utilities
- `email.ts` - Email service
- `validation.ts` - Input validation schemas

## 🔧 Development Tools

### Code Quality

#### ESLint Configuration
```json
{
  "extends": [
    "next/core-web-vitals",
    "@typescript-eslint/recommended"
  ],
  "rules": {
    "@typescript-eslint/no-unused-vars": "error",
    "@typescript-eslint/no-explicit-any": "warn",
    "prefer-const": "error"
  }
}
```

#### Prettier Configuration
```json
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 80,
  "tabWidth": 2
}
```

#### TypeScript Configuration
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["dom", "dom.iterable", "es6"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "node",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

### Development Scripts

#### Package.json Scripts
```json
{
  "scripts": {
    "dev": "next dev --turbopack",
    "build": "next build --turbopack",
    "start": "next start",
    "lint": "eslint . --ext .ts,.tsx,.js,.jsx",
    "lint:fix": "eslint . --ext .ts,.tsx,.js,.jsx --fix",
    "type-check": "tsc --noEmit",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage",
    "test:ci": "jest --ci --coverage --watchAll=false",
    "db:generate": "prisma generate",
    "db:push": "prisma db push",
    "db:migrate": "prisma migrate dev",
    "db:migrate:deploy": "prisma migrate deploy",
    "db:seed": "tsx prisma/seed.ts",
    "db:studio": "prisma studio",
    "docker:build": "docker build -t backend .",
    "docker:run": "docker run -p 3000:3000 backend"
  }
}
```

### Database Development

#### Prisma Schema
```prisma
// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id                String   @id @default(cuid())
  primaryEmail      String
  firstName         String
  lastName          String
  role              String   @default("user")
  isEmailVerified   Boolean  @default(false)
  is2FAEnabled      Boolean  @default(false)
  twoFactorSecret   String?
  provider          String?
  providerId        String?
  lastLoginAt        DateTime?
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt

  // Relations
  emails            Email[]
  passwords         Password?
  passkeys          Passkey[]
  refreshTokens     RefreshToken[]
  auditLogs         AuditLog[]

  @@map("users")
}
```

#### Database Commands
```bash
# Generate Prisma client
npm run db:generate

# Create and apply migration
npm run db:migrate

# Reset database (development only)
npm run db:push --force-reset

# Open Prisma Studio
npm run db:studio

# Seed database
npm run db:seed
```

### Testing Development

#### Running Tests
```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run specific test file
npm test -- auth.test.ts

# Run tests matching pattern
npm test -- --testPathPattern=auth
```

#### Writing Tests
```typescript
// Example test structure
import { describe, it, expect, beforeEach } from '@jest/globals';
import { functionToTest } from '@/lib/function';

describe('Function Name', () => {
  beforeEach(() => {
    // Setup before each test
  });

  it('should do something specific', () => {
    // Arrange
    const input = 'test input';
    
    // Act
    const result = functionToTest(input);
    
    // Assert
    expect(result).toBe('expected output');
  });
});
```

## 🐳 Docker Development

### Docker Compose Setup

#### docker-compose.dev.yml
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: backend_dev
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

  mailhog:
    image: mailhog/mailhog
    ports:
      - "1025:1025"
      - "8025:8025"

  backend:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=development
      - DATABASE_URL=postgresql://postgres:password@postgres:5432/backend_dev
      - REDIS_URL=redis://redis:6379
    depends_on:
      - postgres
      - redis
    volumes:
      - .:/app
      - /app/node_modules

volumes:
  postgres_data:
  redis_data:
```

#### Dockerfile
```dockerfile
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app
ENV NODE_ENV production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

CMD ["node", "server.js"]
```

### Docker Commands
```bash
# Start development environment
docker-compose -f docker-compose.dev.yml up -d

# View logs
docker-compose -f docker-compose.dev.yml logs -f

# Stop development environment
docker-compose -f docker-compose.dev.yml down

# Rebuild containers
docker-compose -f docker-compose.dev.yml up --build
```

## 🔍 Debugging

### VS Code Configuration

#### Launch Configuration
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug Next.js",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/node_modules/.bin/next",
      "args": ["dev"],
      "console": "integratedTerminal",
      "skipFiles": ["<node_internals>/**"]
    },
    {
      "name": "Debug Tests",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/node_modules/.bin/jest",
      "args": ["--runInBand", "--detectOpenHandles"],
      "console": "integratedTerminal",
      "internalConsoleOptions": "neverOpen"
    }
  ]
}
```

#### Debug Settings
```json
{
  "debug.javascript.usePreview": true,
  "debug.javascript.breakOnConditionalError": true,
  "debug.javascript.unmapMissingSources": true
}
```

### Debugging Techniques

#### Console Logging
```typescript
// Use structured logging
console.log('User login attempt:', {
  email: user.email,
  timestamp: new Date().toISOString(),
  ip: request.ip
});
```

#### Debug Environment Variables
```env
# Enable debug logging
DEBUG=true
LOG_LEVEL=debug

# Enable Prisma query logging
DATABASE_URL="postgresql://user:pass@localhost:5432/db?schema=public&log=query"
```

#### Error Handling
```typescript
try {
  const result = await riskyOperation();
  return result;
} catch (error) {
  console.error('Operation failed:', {
    error: error.message,
    stack: error.stack,
    context: { userId, operation }
  });
  throw error;
}
```

## 📊 Monitoring Development

### Health Checks

#### Development Health Endpoint
```typescript
// src/app/api/health/route.ts
export async function GET() {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      database: await checkDatabase(),
      redis: await checkRedis(),
      email: await checkEmail()
    }
  };
  
  return NextResponse.json(health);
}
```

### Performance Monitoring

#### Development Metrics
```typescript
// src/lib/monitoring/logger.ts
export const logger = {
  info: (message: string, meta?: any) => {
    console.log(`[INFO] ${message}`, meta);
  },
  error: (message: string, error?: Error, meta?: any) => {
    console.error(`[ERROR] ${message}`, error, meta);
  },
  warn: (message: string, meta?: any) => {
    console.warn(`[WARN] ${message}`, meta);
  }
};
```

## 🚀 Hot Reloading

### Next.js Development Server

#### Turbopack Configuration
```typescript
// next.config.ts
const nextConfig = {
  experimental: {
    turbo: {
      rules: {
        '*.svg': {
          loaders: ['@svgr/webpack'],
          as: '*.js',
        },
      },
    },
  },
};

export default nextConfig;
```

#### File Watching
```bash
# Start with file watching
npm run dev

# Watch specific directories
npm run dev -- --watch-dir=src/lib
```

## 🔧 Environment Management

### Environment Variables

#### Development Environment
```env
# .env.local
NODE_ENV=development
PORT=3000

# Database
DATABASE_URL="postgresql://user:pass@localhost:5432/backend_dev"

# Redis
REDIS_URL="redis://localhost:6379"

# JWT
JWT_ACCESS_SECRET="dev-access-secret"
JWT_REFRESH_SECRET="dev-refresh-secret"
JWT_ACCESS_EXPIRY="15m"
JWT_REFRESH_EXPIRY="7d"

# Email (MailHog for development)
SMTP_HOST="localhost"
SMTP_PORT="1025"
SMTP_USER=""
SMTP_PASS=""

# CORS
CORS_ORIGIN="http://localhost:3000,http://localhost:3001"

# Rate Limiting
RATE_LIMIT_WINDOW_MS="900000"
RATE_LIMIT_MAX_REQUESTS="100"
```

#### Environment Validation
```typescript
// src/lib/env.ts
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
});

export const env = envSchema.parse(process.env);
```

## 📝 Development Workflow

### Git Workflow

#### Branch Naming
```bash
# Feature branches
feature/user-authentication
feature/email-verification
feature/passkey-support

# Bug fixes
fix/login-validation
fix/rate-limiting

# Hotfixes
hotfix/security-patch
```

#### Commit Messages
```bash
# Format: type(scope): description
feat(auth): add 2FA support
fix(api): resolve rate limiting issue
docs(api): update authentication endpoints
test(auth): add login flow tests
```

### Code Review Process

#### Pull Request Template
```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] Unit tests pass
- [ ] Integration tests pass
- [ ] Manual testing completed

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
- [ ] No breaking changes
```

### Development Best Practices

#### Code Organization
```typescript
// Use barrel exports
// src/lib/index.ts
export * from './auth';
export * from './db';
export * from './cache';

// Use consistent naming
const userService = new UserService();
const authMiddleware = createAuthMiddleware();
```

#### Error Handling
```typescript
// Use custom error classes
export class ValidationError extends Error {
  constructor(message: string, public field: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

// Handle errors consistently
try {
  const result = await operation();
  return NextResponse.json(result);
} catch (error) {
  if (error instanceof ValidationError) {
    return NextResponse.json(
      { error: 'Validation Error', message: error.message },
      { status: 400 }
    );
  }
  
  console.error('Unexpected error:', error);
  return NextResponse.json(
    { error: 'Internal Server Error' },
    { status: 500 }
  );
}
```

This comprehensive development guide ensures a smooth and efficient development experience for the React Native Backend.
