# Troubleshooting Guide

This guide provides solutions to common issues encountered when working with the React Native Backend.

## 🚨 Common Issues

### Development Issues

#### Application Won't Start

**Symptoms:**
- Server fails to start
- Port already in use error
- Environment variable errors

**Solutions:**

1. **Check Port Availability**
   ```bash
   # Check if port 3000 is in use
   lsof -i :3000
   
   # Kill process using port 3000
   kill -9 $(lsof -t -i:3000)
   
   # Use different port
   PORT=3001 npm run dev
   ```

2. **Check Environment Variables**
   ```bash
   # Verify .env.local exists
   ls -la .env.local
   
   # Check environment variables
   cat .env.local
   
   # Set missing variables
   export DATABASE_URL="postgresql://user:pass@localhost:5432/db"
   export REDIS_URL="redis://localhost:6379"
   ```

3. **Clear Node Modules**
   ```bash
   # Remove node_modules and reinstall
   rm -rf node_modules package-lock.json
   npm install
   ```

#### Database Connection Issues

**Symptoms:**
- Database connection errors
- Migration failures
- Prisma client errors

**Solutions:**

1. **Check Database Status**
   ```bash
   # Check PostgreSQL status
   sudo systemctl status postgresql
   
   # Start PostgreSQL
   sudo systemctl start postgresql
   
   # Check database exists
   psql -h localhost -U postgres -l
   ```

2. **Verify Database URL**
   ```bash
   # Test database connection
   psql $DATABASE_URL
   
   # Check Prisma connection
   npx prisma db pull
   ```

3. **Reset Database**
   ```bash
   # Reset database (development only)
   npx prisma db push --force-reset
   
   # Run migrations
   npx prisma migrate dev
   
   # Generate Prisma client
   npx prisma generate
   ```

#### Redis Connection Issues

**Symptoms:**
- Redis connection errors
- Cache operations failing
- Session storage issues

**Solutions:**

1. **Check Redis Status**
   ```bash
   # Check Redis status
   sudo systemctl status redis-server
   
   # Start Redis
   sudo systemctl start redis-server
   
   # Test Redis connection
   redis-cli ping
   ```

2. **Verify Redis Configuration**
   ```bash
   # Check Redis configuration
   redis-cli config get requirepass
   
   # Test with password
   redis-cli -a your_password ping
   ```

#### Build Issues

**Symptoms:**
- TypeScript compilation errors
- Build failures
- Module resolution errors

**Solutions:**

1. **Check TypeScript Configuration**
   ```bash
   # Check TypeScript config
   npx tsc --noEmit
   
   # Fix TypeScript errors
   npm run type-check
   ```

2. **Clear Build Cache**
   ```bash
   # Clear Next.js cache
   rm -rf .next
   
   # Clear TypeScript cache
   rm -rf node_modules/.cache
   
   # Rebuild
   npm run build
   ```

### Testing Issues

#### Tests Failing

**Symptoms:**
- Tests not running
- Mock failures
- Database test issues

**Solutions:**

1. **Check Test Configuration**
   ```bash
   # Run tests with verbose output
   npm test -- --verbose
   
   # Run specific test file
   npm test -- auth.test.ts
   
   # Run tests in watch mode
   npm run test:watch
   ```

2. **Fix Mock Issues**
   ```typescript
   // Clear mocks between tests
   beforeEach(() => {
     jest.clearAllMocks();
   });
   
   // Reset modules
   jest.resetModules();
   ```

3. **Database Test Issues**
   ```bash
   # Use test database
   DATABASE_URL="postgresql://user:pass@localhost:5432/test_db" npm test
   
   # Reset test database
   npx prisma db push --force-reset
   ```

#### Coverage Issues

**Symptoms:**
- Low test coverage
- Coverage not generating
- Missing coverage files

**Solutions:**

1. **Generate Coverage Report**
   ```bash
   # Run tests with coverage
   npm run test:coverage
   
   # View coverage report
   open coverage/lcov-report/index.html
   ```

2. **Fix Coverage Issues**
   ```bash
   # Check coverage thresholds
   npm run test:coverage -- --coverageThreshold='{"global":{"branches":80}}'
   ```

### Production Issues

#### Application Crashes

**Symptoms:**
- Application stops responding
- Memory errors
- Unhandled exceptions

**Solutions:**

1. **Check Application Logs**
   ```bash
   # Check PM2 logs
   pm2 logs backend
   
   # Check system logs
   journalctl -u backend -f
   
   # Check application logs
   tail -f /var/log/backend/error.log
   ```

2. **Monitor Resources**
   ```bash
   # Check memory usage
   free -h
   
   # Check CPU usage
   top -p $(pgrep node)
   
   # Check disk space
   df -h
   ```

3. **Restart Application**
   ```bash
   # Restart PM2 process
   pm2 restart backend
   
   # Restart with memory limit
   pm2 restart backend --max-memory-restart 1G
   ```

#### Database Performance Issues

**Symptoms:**
- Slow queries
- Connection timeouts
- High CPU usage

**Solutions:**

1. **Optimize Database**
   ```sql
   -- Analyze tables
   ANALYZE;
   
   -- Vacuum database
   VACUUM ANALYZE;
   
   -- Check slow queries
   SELECT query, mean_time, calls 
   FROM pg_stat_statements 
   ORDER BY mean_time DESC;
   ```

2. **Monitor Database**
   ```bash
   # Check database connections
   psql -c "SELECT count(*) FROM pg_stat_activity;"
   
   # Check database size
   psql -c "SELECT pg_size_pretty(pg_database_size('backend_prod'));"
   ```

#### Redis Performance Issues

**Symptoms:**
- Slow cache operations
- Memory usage high
- Connection timeouts

**Solutions:**

1. **Monitor Redis**
   ```bash
   # Check Redis memory usage
   redis-cli info memory
   
   # Check Redis performance
   redis-cli --latency
   
   # Check Redis keys
   redis-cli keys "*"
   ```

2. **Optimize Redis**
   ```bash
   # Clear expired keys
   redis-cli --scan --pattern "*" | xargs redis-cli del
   
   # Set memory policy
   redis-cli config set maxmemory-policy allkeys-lru
   ```

### Security Issues

#### Authentication Issues

**Symptoms:**
- Login failures
- Token validation errors
- Session issues

**Solutions:**

1. **Check JWT Configuration**
   ```bash
   # Verify JWT secrets
   echo $JWT_ACCESS_SECRET
   echo $JWT_REFRESH_SECRET
   
   # Test token generation
   node -e "console.log(require('jsonwebtoken').sign({test: true}, process.env.JWT_ACCESS_SECRET))"
   ```

2. **Check Session Storage**
   ```bash
   # Check Redis session storage
   redis-cli keys "sess:*"
   
   # Check session expiration
   redis-cli ttl "sess:session_id"
   ```

#### Rate Limiting Issues

**Symptoms:**
- Legitimate requests blocked
- Rate limits not working
- Inconsistent rate limiting

**Solutions:**

1. **Check Rate Limit Configuration**
   ```bash
   # Check rate limit settings
   redis-cli keys "rate_limit:*"
   
   # Clear rate limit entries
   redis-cli keys "rate_limit:*" | xargs redis-cli del
   ```

2. **Adjust Rate Limits**
   ```env
   # Increase rate limits
   RATE_LIMIT_WINDOW_MS=900000
   RATE_LIMIT_MAX_REQUESTS=200
   ```

### API Issues

#### CORS Issues

**Symptoms:**
- CORS errors in browser
- Preflight request failures
- Cross-origin requests blocked

**Solutions:**

1. **Check CORS Configuration**
   ```typescript
   // Verify CORS settings
   const corsConfig = {
     origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'],
     credentials: true
   };
   ```

2. **Update CORS Settings**
   ```env
   # Add allowed origins
   CORS_ORIGIN="https://yourdomain.com,https://app.yourdomain.com"
   ```

#### API Gateway Issues

**Symptoms:**
- Gateway not routing requests
- Middleware not working
- Load balancing issues

**Solutions:**

1. **Check Gateway Configuration**
   ```bash
   # Check gateway status
   curl http://localhost:3000/api/gateway/info
   
   # Check gateway stats
   curl http://localhost:3000/api/gateway/stats
   ```

2. **Restart Gateway**
   ```bash
   # Restart application
   pm2 restart backend
   
   # Check gateway logs
   pm2 logs backend --lines 100
   ```

### Email Issues

#### Email Not Sending

**Symptoms:**
- Email verification not working
- Password reset emails not sent
- SMTP connection errors

**Solutions:**

1. **Check SMTP Configuration**
   ```bash
   # Test SMTP connection
   telnet smtp.gmail.com 587
   
   # Check email configuration
   echo $SMTP_HOST
   echo $SMTP_PORT
   echo $SMTP_USER
   ```

2. **Test Email Service**
   ```typescript
   // Test email sending
   import { sendEmail } from '@/lib/email';
   
   await sendEmail({
     to: 'test@example.com',
     subject: 'Test Email',
     text: 'This is a test email'
   });
   ```

#### Email Template Issues

**Symptoms:**
- Email templates not rendering
- HTML emails not displaying
- Template variables not working

**Solutions:**

1. **Check Template Files**
   ```bash
   # Check template directory
   ls -la src/lib/email/templates/
   
   # Verify template syntax
   cat src/lib/email/templates/verification.html
   ```

2. **Test Template Rendering**
   ```typescript
   // Test template rendering
   const template = await renderTemplate('verification', {
     name: 'John Doe',
     link: 'https://example.com/verify?token=123'
   });
   ```

## 🔧 Debugging Tools

### Development Debugging

#### VS Code Debugging
```json
// .vscode/launch.json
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
    }
  ]
}
```

#### Node.js Debugging
```bash
# Debug with inspector
node --inspect server.js

# Debug with breakpoints
node --inspect-brk server.js

# Debug specific file
node --inspect src/app/api/auth/login/route.ts
```

### Production Debugging

#### Log Analysis
```bash
# Check application logs
tail -f /var/log/backend/combined.log

# Search for errors
grep -i error /var/log/backend/combined.log

# Check specific time range
grep "2024-01-01" /var/log/backend/combined.log
```

#### Performance Monitoring
```bash
# Monitor CPU usage
htop

# Monitor memory usage
free -h

# Monitor disk I/O
iotop

# Monitor network
nethogs
```

### Database Debugging

#### Query Analysis
```sql
-- Enable query logging
SET log_statement = 'all';
SET log_duration = on;
SET log_min_duration_statement = 1000;

-- Check slow queries
SELECT query, mean_time, calls 
FROM pg_stat_statements 
ORDER BY mean_time DESC 
LIMIT 10;
```

#### Connection Monitoring
```sql
-- Check active connections
SELECT count(*) FROM pg_stat_activity;

-- Check connection details
SELECT pid, usename, application_name, client_addr, state 
FROM pg_stat_activity;
```

## 📊 Monitoring and Alerting

### Health Checks

#### Application Health
```bash
# Check application health
curl http://localhost:3000/api/health

# Check database health
curl http://localhost:3000/api/health/database

# Check Redis health
curl http://localhost:3000/api/health/redis
```

#### System Health
```bash
# Check system resources
df -h
free -h
uptime

# Check service status
systemctl status postgresql
systemctl status redis-server
systemctl status nginx
```

### Alerting Setup

#### Email Alerts
```bash
# Configure email alerts
echo "Application is down" | mail -s "Alert: Backend Down" admin@yourdomain.com
```

#### Slack Alerts
```bash
# Slack webhook alerts
curl -X POST -H 'Content-type: application/json' \
  --data '{"text":"Application is down"}' \
  https://hooks.slack.com/services/YOUR/SLACK/WEBHOOK
```

## 🚀 Performance Optimization

### Application Optimization

#### Memory Optimization
```bash
# Set Node.js memory limit
export NODE_OPTIONS="--max-old-space-size=2048"

# Monitor memory usage
node --inspect --max-old-space-size=2048 server.js
```

#### Database Optimization
```sql
-- Create indexes for better performance
CREATE INDEX idx_users_email ON users(primary_email);
CREATE INDEX idx_emails_user_id ON emails(user_id);
CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);

-- Analyze query performance
EXPLAIN ANALYZE SELECT * FROM users WHERE primary_email = 'test@example.com';
```

#### Redis Optimization
```bash
# Configure Redis memory
redis-cli config set maxmemory 512mb
redis-cli config set maxmemory-policy allkeys-lru

# Monitor Redis performance
redis-cli --latency-history
```

### Caching Strategy

#### Application Caching
```typescript
// Implement caching
const cacheKey = `user:${userId}`;
const cachedUser = await cache.get(cacheKey);

if (!cachedUser) {
  const user = await prisma.user.findUnique({
    where: { id: userId }
  });
  await cache.set(cacheKey, user, 3600); // 1 hour
  return user;
}

return cachedUser;
```

#### Database Caching
```sql
-- Use materialized views for complex queries
CREATE MATERIALIZED VIEW user_stats AS
SELECT 
  COUNT(*) as total_users,
  COUNT(*) FILTER (WHERE is_email_verified = true) as verified_users
FROM users;

-- Refresh materialized view
REFRESH MATERIALIZED VIEW user_stats;
```

## 📞 Getting Help

### Community Support

#### GitHub Issues
- Create detailed issue reports
- Include error logs and steps to reproduce
- Use issue templates

#### Documentation
- Check existing documentation
- Search for similar issues
- Contribute to documentation

### Professional Support

#### Contact Information
- **Email**: support@yourdomain.com
- **Slack**: #backend-support
- **Discord**: Backend Development Server

#### Support Levels
- **Community**: Free support via GitHub
- **Professional**: Paid support with SLA
- **Enterprise**: Dedicated support team

This comprehensive troubleshooting guide should help resolve most issues encountered with the React Native Backend. If you continue to experience problems, please create a detailed issue report with logs and steps to reproduce the problem.
