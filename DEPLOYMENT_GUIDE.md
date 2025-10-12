# Complete Deployment Guide

This guide will help you deploy the complete authentication system with PostgreSQL, Redis, and all client applications.

## 🚀 Quick Start with Railway

### Step 1: Prepare for Railway Deployment

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "Complete authentication system with PostgreSQL and Redis"
   git push origin main
   ```

2. **Install Railway CLI**
   ```bash
   npm install -g @railway/cli
   ```

3. **Login to Railway**
   ```bash
   railway login
   ```

### Step 2: Deploy Backend to Railway

1. **Initialize Railway Project**
   ```bash
   cd backend
   railway init
   ```

2. **Add Services**
   ```bash
   # Add PostgreSQL
   railway add postgresql
   
   # Add Redis
   railway add redis
   ```

3. **Set Environment Variables**
   ```bash
   # Database (automatically set by Railway)
   railway variables set DATABASE_URL="$DATABASE_URL"
   
   # JWT Secrets
   railway variables set JWT_ACCESS_SECRET="your-super-secret-access-key-$(openssl rand -hex 32)"
   railway variables set JWT_REFRESH_SECRET="your-super-secret-refresh-key-$(openssl rand -hex 32)"
   
   # Email Configuration
   railway variables set EMAIL_HOST="smtp.gmail.com"
   railway variables set EMAIL_PORT="587"
   railway variables set EMAIL_USER="your-email@gmail.com"
   railway variables set EMAIL_PASS="your-app-password"
   
   # WebAuthn Configuration
   railway variables set WEBAUTHN_RP_ID="your-domain.railway.app"
   railway variables set WEBAUTHN_RP_NAME="Auth System"
   railway variables set WEBAUTHN_ORIGIN="https://your-domain.railway.app"
   
   # CORS Configuration
   railway variables set CORS_ORIGIN="https://your-domain.railway.app,https://your-web-app.railway.app"
   
   # Rate Limiting
   railway variables set RATE_LIMIT_WINDOW_MS="900000"
   railway variables set RATE_LIMIT_MAX_REQUESTS="100"
   
   # Redis Configuration (automatically set by Railway)
   railway variables set REDIS_HOST="$REDIS_HOST"
   railway variables set REDIS_PORT="$REDIS_PORT"
   railway variables set REDIS_PASSWORD="$REDIS_PASSWORD"
   ```

4. **Deploy Backend**
   ```bash
   railway up
   ```

5. **Run Database Migrations**
   ```bash
   railway run npx prisma migrate deploy
   railway run npx prisma generate
   ```

### Step 3: Deploy Web Applications

#### React.js Web App
```bash
cd web-app
railway init
railway up
```

#### Nuxt.js Web App
```bash
cd nuxt-app
railway init
railway up
```

### Step 4: Configure Mobile Apps

#### React Native (Expo)
1. Update API base URL in `mobile/src/services/api.ts`
2. Build with EAS:
   ```bash
   cd mobile
   npx eas build --platform android
   ```

#### Flutter
1. Update API base URL in `flutter_app/lib/services/api_service.dart`
2. Build APK:
   ```bash
   cd flutter_app
   flutter build apk --release
   ```

## 🔧 Local Development Setup

### Prerequisites
- Node.js 18+
- Docker (for PostgreSQL and Redis)
- Git

### Step 1: Start Database Services
```bash
cd backend
docker compose up -d
```

### Step 2: Run Database Migrations
```bash
npx prisma migrate dev --name init
npx prisma generate
```

### Step 3: Start Backend
```bash
npm run dev
```

### Step 4: Start Web Applications
```bash
# React.js (Terminal 1)
cd web-app
npm start

# Nuxt.js (Terminal 2)
cd nuxt-app
npm run dev
```

### Step 5: Start Mobile Applications
```bash
# React Native (Terminal 3)
cd mobile
npm start

# Flutter (Terminal 4)
cd flutter_app
flutter run
```

## 📊 Monitoring and Health Checks

### Health Check Endpoints
- **Backend**: `https://your-domain.railway.app/api/health`
- **Database**: Check PostgreSQL connection
- **Redis**: Check Redis connection
- **Rate Limiting**: Monitor request rates

### Logs and Debugging
```bash
# View Railway logs
railway logs

# Connect to database
railway connect postgres

# Connect to Redis
railway connect redis
```

## 🔒 Security Configuration

### Environment Variables Checklist
- [ ] Strong JWT secrets (32+ characters)
- [ ] Secure database passwords
- [ ] Valid email credentials
- [ ] Correct CORS origins
- [ ] Rate limiting configured
- [ ] HTTPS enabled

### Security Headers
- X-Content-Type-Options: nosniff
- X-Frame-Options: DENY
- X-XSS-Protection: 1; mode=block
- Strict-Transport-Security (HTTPS only)

## 🚀 Production Optimizations

### Database
- Connection pooling
- Query optimization
- Regular backups
- Read replicas for high traffic

### Redis
- Memory optimization
- Persistence configuration
- Clustering for high availability

### API Gateway
- Rate limiting per endpoint
- Request validation
- Response caching
- Load balancing

## 📱 Mobile App Distribution

### React Native (Expo)
1. **EAS Build Configuration**
   ```json
   {
     "build": {
       "production": {
         "android": {
           "buildType": "apk"
         }
       }
     }
   }
   ```

2. **Build Commands**
   ```bash
   npx eas build --platform android --profile production
   ```

### Flutter
1. **Build Configuration**
   ```yaml
   # android/app/build.gradle
   android {
     buildTypes {
       release {
         signingConfig signingConfigs.release
       }
     }
   }
   ```

2. **Build Commands**
   ```bash
   flutter build apk --release
   flutter build appbundle --release
   ```

## 🔄 CI/CD Pipeline

### GitHub Actions
```yaml
name: Deploy to Railway
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm install
      - run: npm ci
      - run: npx prisma generate
      - run: npx prisma migrate deploy
```

## 📈 Performance Monitoring

### Metrics to Monitor
- API response times
- Database query performance
- Redis cache hit rates
- Memory usage
- CPU utilization
- Error rates

### Tools
- Railway built-in metrics
- Application Performance Monitoring (APM)
- Database monitoring
- Redis monitoring

## 🛠️ Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Check DATABASE_URL format
   - Verify PostgreSQL service is running
   - Run migrations: `npx prisma migrate deploy`

2. **Redis Connection Failed**
   - Check REDIS_HOST and REDIS_PORT
   - Verify Redis service is running
   - Test connection: `redis-cli ping`

3. **Build Failures**
   - Check Node.js version compatibility
   - Verify all dependencies are installed
   - Check for TypeScript errors

4. **CORS Issues**
   - Update CORS_ORIGIN with correct domains
   - Check frontend API base URLs
   - Verify HTTPS configuration

### Debug Commands
```bash
# Check service status
railway status

# View environment variables
railway variables

# Connect to services
railway connect postgres
railway connect redis

# View logs
railway logs --tail
```

## 📚 Additional Resources

- [Railway Documentation](https://docs.railway.app)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Redis Documentation](https://redis.io/docs)
- [Next.js Documentation](https://nextjs.org/docs)
- [React Native Documentation](https://reactnative.dev/docs)
- [Flutter Documentation](https://flutter.dev/docs)
