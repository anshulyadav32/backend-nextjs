# Railway Deployment Guide

This guide will help you deploy the authentication system to Railway with PostgreSQL and Redis.

## Prerequisites

1. **Railway Account**: Sign up at [railway.app](https://railway.app)
2. **GitHub Repository**: Push your code to GitHub
3. **Railway CLI** (optional): `npm install -g @railway/cli`

## Step 1: Create Railway Project

### Option A: Using Railway Dashboard
1. Go to [railway.app](https://railway.app)
2. Click "New Project"
3. Select "Deploy from GitHub repo"
4. Choose your repository
5. Railway will automatically detect it's a Node.js project

### Option B: Using Railway CLI
```bash
# Install Railway CLI
npm install -g @railway/cli

# Login to Railway
railway login

# Initialize project
railway init

# Link to existing project
railway link
```

## Step 2: Add Services

### PostgreSQL Database
1. In your Railway project dashboard
2. Click "New Service"
3. Select "Database" → "PostgreSQL"
4. Railway will automatically provision a PostgreSQL database
5. Copy the `DATABASE_URL` from the service variables

### Redis Cache
1. Click "New Service"
2. Select "Database" → "Redis"
3. Railway will provision a Redis instance
4. Copy the `REDIS_URL` from the service variables

## Step 3: Configure Environment Variables

In your Railway project dashboard, go to "Variables" and add:

### Database
```
DATABASE_URL=postgresql://postgres:password@containers-us-west-xxx.railway.app:5432/railway
```

### Redis
```
REDIS_HOST=containers-us-west-xxx.railway.app
REDIS_PORT=6379
REDIS_PASSWORD=your-redis-password
```

### JWT Secrets
```
JWT_ACCESS_SECRET=your-super-secret-access-key-change-in-production-12345
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-in-production-67890
```

### Email Configuration
```
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
```

### WebAuthn Configuration
```
WEBAUTHN_RP_ID=your-domain.railway.app
WEBAUTHN_RP_NAME=Auth System
WEBAUTHN_ORIGIN=https://your-domain.railway.app
```

### CORS Configuration
```
CORS_ORIGIN=https://your-domain.railway.app,https://your-web-app.railway.app
```

### Rate Limiting
```
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

## Step 4: Deploy

### Automatic Deployment
Railway will automatically deploy when you push to your main branch.

### Manual Deployment
```bash
# Deploy current branch
railway up

# Deploy specific branch
railway up --detach
```

## Step 5: Database Migration

After deployment, run database migrations:

```bash
# Connect to Railway service
railway connect

# Run Prisma migrations
npx prisma migrate deploy

# Generate Prisma client
npx prisma generate
```

## Step 6: Verify Deployment

1. **Health Check**: Visit `https://your-domain.railway.app/api/health`
2. **API Endpoints**: Test authentication endpoints
3. **Database**: Verify data persistence
4. **Redis**: Check caching functionality

## Step 7: Configure Custom Domain (Optional)

1. In Railway dashboard, go to "Settings"
2. Click "Domains"
3. Add your custom domain
4. Update CORS_ORIGIN with your custom domain

## Environment-Specific Configuration

### Development
```bash
# Local development
npm run dev
```

### Production
```bash
# Production build
npm run build
npm run start
```

## Monitoring and Logs

### View Logs
```bash
# Using Railway CLI
railway logs

# Or in Railway dashboard
# Go to your service → "Logs" tab
```

### Metrics
- Railway provides built-in metrics
- Monitor CPU, memory, and network usage
- Set up alerts for critical issues

## Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Check DATABASE_URL format
   - Verify PostgreSQL service is running
   - Run `npx prisma migrate deploy`

2. **Redis Connection Failed**
   - Check REDIS_HOST and REDIS_PORT
   - Verify Redis service is running
   - Test connection with `redis-cli`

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

# Connect to database
railway connect postgres

# Connect to Redis
railway connect redis
```

## Scaling

### Horizontal Scaling
- Railway automatically handles load balancing
- Add more instances in Railway dashboard
- Configure auto-scaling based on traffic

### Database Scaling
- Upgrade PostgreSQL plan for more resources
- Consider read replicas for high-traffic applications
- Implement connection pooling

## Security Best Practices

1. **Environment Variables**
   - Never commit secrets to Git
   - Use Railway's secure environment variables
   - Rotate secrets regularly

2. **Database Security**
   - Use strong passwords
   - Enable SSL connections
   - Regular backups

3. **API Security**
   - Implement rate limiting
   - Use HTTPS only
   - Validate all inputs
   - Monitor for suspicious activity

## Cost Optimization

1. **Resource Usage**
   - Monitor CPU and memory usage
   - Right-size your services
   - Use Railway's usage analytics

2. **Database Optimization**
   - Optimize queries
   - Use Redis for caching
   - Implement connection pooling

3. **CDN and Caching**
   - Use Railway's global CDN
   - Implement proper caching headers
   - Optimize static assets

## Support

- **Railway Documentation**: [docs.railway.app](https://docs.railway.app)
- **Community Discord**: [Railway Discord](https://discord.gg/railway)
- **GitHub Issues**: Create issues in your repository
