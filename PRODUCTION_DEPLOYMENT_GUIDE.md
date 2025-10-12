# 🚀 Production Deployment Guide

This guide covers deploying your enterprise-grade Next.js backend with advanced authentication, API Gateway, monitoring, and security features.

## 📋 Prerequisites

- Node.js 18+
- Docker & Docker Compose
- PostgreSQL 15+
- Redis 7+
- Railway account (or your preferred cloud provider)
- Domain name (optional)

## 🏗️ Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Load Balancer │    │   API Gateway   │    │   Microservices │
│     (Nginx)     │───▶│   (Next.js)     │───▶│   (Auth, User)  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   SSL/TLS       │    │   Monitoring    │    │   Database      │
│   Certificates  │    │   (Sentry)       │    │   (PostgreSQL)  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌─────────────────┐
                       │   Cache Layer   │
                       │     (Redis)     │
                       └─────────────────┘
```

## 🔧 Environment Configuration

### Required Environment Variables

```bash
# Core Application
NODE_ENV=production
PORT=3000
HOST=0.0.0.0

# Database
DATABASE_URL=postgresql://username:password@host:5432/database

# Redis Cache
REDIS_URL=redis://username:password@host:6379
REDIS_HOST=your-redis-host
REDIS_PORT=6379
REDIS_PASSWORD=your-redis-password

# JWT Authentication
JWT_ACCESS_SECRET=your-super-secret-access-key-min-32-chars
JWT_REFRESH_SECRET=your-super-secret-refresh-key-min-32-chars
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# Email Service
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# API Gateway
GATEWAY_PORT=3000
CORS_ORIGIN=https://yourdomain.com,https://app.yourdomain.com
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Load Balancer
LOAD_BALANCER_ENABLED=true
LOAD_BALANCER_STRATEGY=round-robin
HEALTH_CHECK_INTERVAL=30000

# Circuit Breaker
CIRCUIT_BREAKER_ENABLED=true
CIRCUIT_BREAKER_FAILURE_THRESHOLD=5
CIRCUIT_BREAKER_TIMEOUT=60000
CIRCUIT_BREAKER_SUCCESS_THRESHOLD=3

# Monitoring
SENTRY_DSN=your-sentry-dsn
LOGGING_ENABLED=true
LOG_LEVEL=info
MAX_LOGS=1000

# Security
BCRYPT_ROUNDS=12
SESSION_SECRET=your-session-secret
```

## 🐳 Docker Deployment

### 1. Build and Run with Docker Compose

```bash
# Clone repository
git clone https://github.com/1st-person/neetjs-backend.git
cd neetjs-backend

# Copy environment file
cp .env.example .env.production

# Edit environment variables
nano .env.production

# Build and start services
docker-compose -f docker-compose.prod.yml up -d

# Check logs
docker-compose -f docker-compose.prod.yml logs -f

# Run database migrations
docker-compose -f docker-compose.prod.yml exec app npm run db:migrate:deploy
```

### 2. Individual Docker Commands

```bash
# Build image
docker build -t neetjs-backend .

# Run with environment file
docker run -d \
  --name neetjs-backend \
  --env-file .env.production \
  -p 3000:3000 \
  neetjs-backend

# Run with volume mounts
docker run -d \
  --name neetjs-backend \
  --env-file .env.production \
  -v $(pwd)/logs:/app/logs \
  -p 3000:3000 \
  neetjs-backend
```

## ☁️ Railway Deployment

### 1. Connect GitHub Repository

1. Go to [railway.app](https://railway.app)
2. Click "New Project"
3. Select "Deploy from GitHub repo"
4. Choose `1st-person/neetjs-backend`

### 2. Add Services

#### PostgreSQL Database
```bash
# Railway will automatically provide:
DATABASE_URL=postgresql://postgres:password@containers-us-west-xxx.railway.app:5432/railway
```

#### Redis Cache
```bash
# Railway will automatically provide:
REDIS_URL=redis://default:password@containers-us-west-xxx.railway.app:6379
```

### 3. Configure Environment Variables

In Railway dashboard, add these variables:

```bash
# Authentication
JWT_ACCESS_SECRET=your-super-secret-access-key
JWT_REFRESH_SECRET=your-super-secret-refresh-key

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# Email
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Monitoring
SENTRY_DSN=your-sentry-dsn

# CORS
CORS_ORIGIN=https://your-domain.railway.app
```

### 4. Deploy

Railway will automatically:
- Build your application
- Run database migrations
- Deploy to production
- Provide HTTPS endpoint

## 🔒 Security Configuration

### 1. SSL/TLS Setup

```bash
# Using Let's Encrypt with Certbot
sudo certbot --nginx -d yourdomain.com

# Or with Railway (automatic)
# Railway provides SSL certificates automatically
```

### 2. Security Headers

The application includes comprehensive security headers:

```typescript
// Automatically applied by middleware
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Strict-Transport-Security: max-age=31536000
Referrer-Policy: strict-origin-when-cross-origin
```

### 3. Rate Limiting

```bash
# API Gateway rate limiting
RATE_LIMIT_WINDOW_MS=900000    # 15 minutes
RATE_LIMIT_MAX_REQUESTS=100    # 100 requests per window

# Authentication rate limiting
AUTH_RATE_LIMIT_WINDOW_MS=900000
AUTH_RATE_LIMIT_MAX_REQUESTS=5
```

## 📊 Monitoring & Observability

### 1. Sentry Error Tracking

```bash
# Add to environment variables
SENTRY_DSN=https://your-sentry-dsn@sentry.io/project-id
```

### 2. Application Logs

```bash
# View logs in Railway
railway logs

# View logs in Docker
docker-compose logs -f app

# View specific service logs
docker-compose logs -f postgres
docker-compose logs -f redis
```

### 3. Health Checks

```bash
# Application health
curl https://your-domain.railway.app/api/health

# Gateway health
curl https://your-domain.railway.app/api/gateway/info

# Service statistics
curl https://your-domain.railway.app/api/gateway/stats
```

## 🧪 Testing in Production

### 1. Run Test Suite

```bash
# Install dependencies
npm install

# Run tests
npm run test:ci

# Run with coverage
npm run test:coverage
```

### 2. Load Testing

```bash
# Install artillery
npm install -g artillery

# Run load test
artillery run load-test.yml
```

### 3. Security Testing

```bash
# Install security scanner
npm install -g @snyk/cli

# Run security scan
snyk test
```

## 🔄 CI/CD Pipeline

The GitHub Actions workflow automatically:

1. **Lints and Tests**: Runs ESLint, TypeScript checks, and Jest tests
2. **Security Scanning**: Scans for vulnerabilities with Trivy
3. **Builds Docker Image**: Creates production-ready container
4. **Deploys to Railway**: Automatically deploys on push to main
5. **Runs Health Checks**: Verifies deployment success

### Manual Deployment

```bash
# Deploy to Railway manually
railway login
railway link
railway up
```

## 📈 Performance Optimization

### 1. Database Optimization

```sql
-- Add indexes for better performance
CREATE INDEX CONCURRENTLY idx_users_email ON users(email);
CREATE INDEX CONCURRENTLY idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX CONCURRENTLY idx_audit_logs_created_at ON audit_logs(created_at);
```

### 2. Redis Caching

```bash
# Configure Redis for production
REDIS_MAXMEMORY=256mb
REDIS_MAXMEMORY_POLICY=allkeys-lru
```

### 3. Application Optimization

```bash
# Enable compression
GZIP_ENABLED=true

# Configure connection pooling
DB_POOL_SIZE=10
DB_POOL_TIMEOUT=30000
```

## 🚨 Troubleshooting

### Common Issues

1. **Database Connection Failed**
   ```bash
   # Check database URL
   echo $DATABASE_URL
   
   # Test connection
   psql $DATABASE_URL -c "SELECT 1;"
   ```

2. **Redis Connection Failed**
   ```bash
   # Check Redis URL
   echo $REDIS_URL
   
   # Test connection
   redis-cli -u $REDIS_URL ping
   ```

3. **Authentication Issues**
   ```bash
   # Check JWT secrets
   echo $JWT_ACCESS_SECRET
   echo $JWT_REFRESH_SECRET
   
   # Verify token format
   node -e "console.log(process.env.JWT_ACCESS_SECRET.length)"
   ```

### Debug Commands

```bash
# Check application status
railway status

# View environment variables
railway variables

# Connect to database
railway connect postgres

# View logs
railway logs --tail 100
```

## 📚 API Documentation

### Authentication Endpoints

```bash
# Login
POST /api/auth/advanced/login
{
  "email": "user@example.com",
  "password": "password123"
}

# Register
POST /api/auth/register
{
  "email": "user@example.com",
  "password": "password123",
  "firstName": "John",
  "lastName": "Doe"
}

# 2FA Setup
POST /api/auth/advanced/2fa/setup
Authorization: Bearer <access-token>

# 2FA Verify
POST /api/auth/advanced/2fa/verify
{
  "twoFactorToken": "123456"
}
```

### API Gateway Endpoints

```bash
# Health Check
GET /api/health

# Gateway Info
GET /api/gateway/info

# Gateway Stats
GET /api/gateway/stats

# Service Routes
GET /api/gateway/account/profile
POST /api/gateway/auth/login
```

## 🎯 Production Checklist

- [ ] Environment variables configured
- [ ] Database migrations run
- [ ] SSL certificates installed
- [ ] Security headers configured
- [ ] Rate limiting enabled
- [ ] Monitoring setup
- [ ] Error tracking configured
- [ ] Logs aggregation setup
- [ ] Backup strategy implemented
- [ ] Health checks working
- [ ] Load testing completed
- [ ] Security scan passed
- [ ] Performance optimized
- [ ] Documentation updated

## 🆘 Support

- **Documentation**: See `API_GATEWAY_GUIDE.md`
- **Issues**: Create GitHub issues
- **Monitoring**: Check Sentry dashboard
- **Logs**: Use Railway logs or Docker logs
- **Health**: Monitor `/api/health` endpoint

Your enterprise-grade backend is now ready for production! 🚀
