# Deployment Guide

This guide provides comprehensive instructions for deploying the React Native Backend to production environments.

## 🚀 Production Deployment

### Prerequisites

Before deploying, ensure you have:

- **Production Server**: Linux-based server (Ubuntu 20.04+ recommended)
- **Domain Name**: Configured with SSL certificate
- **Database**: PostgreSQL 14+ with backup strategy
- **Redis**: Redis 6+ for caching and sessions
- **Docker**: Docker and Docker Compose (optional)
- **SSL Certificate**: Valid SSL certificate for HTTPS

### Environment Setup

#### Production Environment Variables

Create a `.env.production` file:

```env
# Application
NODE_ENV=production
PORT=3000
HOST=0.0.0.0

# Database
DATABASE_URL="postgresql://username:password@localhost:5432/backend_prod"
DATABASE_SSL=true

# Redis
REDIS_URL="redis://localhost:6379"
REDIS_TLS=true

# JWT Secrets (use strong, unique secrets)
JWT_ACCESS_SECRET="your-super-secure-access-secret-here"
JWT_REFRESH_SECRET="your-super-secure-refresh-secret-here"
JWT_ACCESS_EXPIRY="15m"
JWT_REFRESH_EXPIRY="7d"

# Email Configuration
SMTP_HOST="smtp.your-provider.com"
SMTP_PORT="587"
SMTP_USER="your-email@domain.com"
SMTP_PASS="your-email-password"
SMTP_FROM="noreply@yourdomain.com"

# CORS Configuration
CORS_ORIGIN="https://yourdomain.com,https://app.yourdomain.com"

# Rate Limiting
RATE_LIMIT_WINDOW_MS="900000"
RATE_LIMIT_MAX_REQUESTS="100"

# Security
BCRYPT_ROUNDS="12"
SESSION_SECRET="your-session-secret"

# Monitoring
SENTRY_DSN="your-sentry-dsn"
LOG_LEVEL="info"

# API Gateway
GATEWAY_PORT="3000"
GATEWAY_HOST="0.0.0.0"
LOAD_BALANCER_ENABLED="true"
CIRCUIT_BREAKER_ENABLED="true"
```

### Database Setup

#### PostgreSQL Configuration

1. **Install PostgreSQL**
   ```bash
   sudo apt update
   sudo apt install postgresql postgresql-contrib
   ```

2. **Create Database and User**
   ```sql
   sudo -u postgres psql
   CREATE DATABASE backend_prod;
   CREATE USER backend_user WITH PASSWORD 'secure_password';
   GRANT ALL PRIVILEGES ON DATABASE backend_prod TO backend_user;
   \q
   ```

3. **Configure PostgreSQL**
   ```bash
   sudo nano /etc/postgresql/14/main/postgresql.conf
   ```
   
   Update configuration:
   ```
   listen_addresses = '*'
   max_connections = 100
   shared_buffers = 256MB
   effective_cache_size = 1GB
   ```

4. **Configure Authentication**
   ```bash
   sudo nano /etc/postgresql/14/main/pg_hba.conf
   ```
   
   Add line:
   ```
   host    backend_prod    backend_user    127.0.0.1/32    md5
   ```

5. **Restart PostgreSQL**
   ```bash
   sudo systemctl restart postgresql
   ```

#### Database Migration

```bash
# Set production database URL
export DATABASE_URL="postgresql://backend_user:secure_password@localhost:5432/backend_prod"

# Run migrations
npm run db:migrate:deploy

# Seed production data (optional)
npm run db:seed
```

### Redis Setup

#### Install and Configure Redis

1. **Install Redis**
   ```bash
   sudo apt install redis-server
   ```

2. **Configure Redis**
   ```bash
   sudo nano /etc/redis/redis.conf
   ```
   
   Update configuration:
   ```
   bind 127.0.0.1
   port 6379
   requirepass your_redis_password
   maxmemory 256mb
   maxmemory-policy allkeys-lru
   ```

3. **Start Redis**
   ```bash
   sudo systemctl start redis-server
   sudo systemctl enable redis-server
   ```

### Application Deployment

#### Method 1: Direct Deployment

1. **Clone Repository**
   ```bash
   git clone <repository-url>
   cd backend
   ```

2. **Install Dependencies**
   ```bash
   npm ci --production
   ```

3. **Build Application**
   ```bash
   npm run build
   ```

4. **Start Application**
   ```bash
   npm start
   ```

#### Method 2: Docker Deployment

1. **Create Dockerfile**
   ```dockerfile
   FROM node:18-alpine AS base

   # Install dependencies only when needed
   FROM base AS deps
   RUN apk add --no-cache libc6-compat
   WORKDIR /app
   COPY package.json package-lock.json ./
   RUN npm ci --only=production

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

2. **Create docker-compose.yml**
   ```yaml
   version: '3.8'

   services:
     backend:
       build: .
       ports:
         - "3000:3000"
       environment:
         - NODE_ENV=production
         - DATABASE_URL=${DATABASE_URL}
         - REDIS_URL=${REDIS_URL}
         - JWT_ACCESS_SECRET=${JWT_ACCESS_SECRET}
         - JWT_REFRESH_SECRET=${JWT_REFRESH_SECRET}
       depends_on:
         - postgres
         - redis
       restart: unless-stopped

     postgres:
       image: postgres:15
       environment:
         POSTGRES_DB: backend_prod
         POSTGRES_USER: backend_user
         POSTGRES_PASSWORD: secure_password
       volumes:
         - postgres_data:/var/lib/postgresql/data
       restart: unless-stopped

     redis:
       image: redis:7-alpine
       command: redis-server --requirepass your_redis_password
       volumes:
         - redis_data:/data
       restart: unless-stopped

     nginx:
       image: nginx:alpine
       ports:
         - "80:80"
         - "443:443"
       volumes:
         - ./nginx.conf:/etc/nginx/nginx.conf
         - ./ssl:/etc/nginx/ssl
       depends_on:
         - backend
       restart: unless-stopped

   volumes:
     postgres_data:
     redis_data:
   ```

3. **Deploy with Docker Compose**
   ```bash
   docker-compose up -d
   ```

### Nginx Configuration

#### SSL Termination

1. **Install Nginx**
   ```bash
   sudo apt install nginx
   ```

2. **Configure Nginx**
   ```nginx
   # /etc/nginx/sites-available/backend
   server {
       listen 80;
       server_name yourdomain.com;
       return 301 https://$server_name$request_uri;
   }

   server {
       listen 443 ssl http2;
       server_name yourdomain.com;

       ssl_certificate /etc/nginx/ssl/cert.pem;
       ssl_certificate_key /etc/nginx/ssl/key.pem;
       ssl_protocols TLSv1.2 TLSv1.3;
       ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512;
       ssl_prefer_server_ciphers off;

       # Security headers
       add_header X-Frame-Options DENY;
       add_header X-Content-Type-Options nosniff;
       add_header X-XSS-Protection "1; mode=block";
       add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

3. **Enable Site**
   ```bash
   sudo ln -s /etc/nginx/sites-available/backend /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl reload nginx
   ```

### SSL Certificate

#### Let's Encrypt (Recommended)

1. **Install Certbot**
   ```bash
   sudo apt install certbot python3-certbot-nginx
   ```

2. **Obtain Certificate**
   ```bash
   sudo certbot --nginx -d yourdomain.com
   ```

3. **Auto-renewal**
   ```bash
   sudo crontab -e
   ```
   
   Add line:
   ```
   0 12 * * * /usr/bin/certbot renew --quiet
   ```

### Process Management

#### PM2 Configuration

1. **Install PM2**
   ```bash
   npm install -g pm2
   ```

2. **Create PM2 Configuration**
   ```json
   // ecosystem.config.js
   module.exports = {
     apps: [{
       name: 'backend',
       script: 'npm',
       args: 'start',
       cwd: '/path/to/backend',
       instances: 'max',
       exec_mode: 'cluster',
       env: {
         NODE_ENV: 'production',
         PORT: 3000
       },
       error_file: './logs/err.log',
       out_file: './logs/out.log',
       log_file: './logs/combined.log',
       time: true
     }]
   };
   ```

3. **Start Application**
   ```bash
   pm2 start ecosystem.config.js
   pm2 save
   pm2 startup
   ```

### Monitoring and Logging

#### Application Monitoring

1. **Health Check Endpoint**
   ```typescript
   // src/app/api/health/route.ts
   export async function GET() {
     const health = {
       status: 'healthy',
       timestamp: new Date().toISOString(),
       uptime: process.uptime(),
       services: {
         database: await checkDatabase(),
         redis: await checkRedis(),
         email: await checkEmail()
       }
     };
     
     return NextResponse.json(health);
   }
   ```

2. **Log Management**
   ```bash
   # Create log directory
   mkdir -p /var/log/backend
   
   # Configure log rotation
   sudo nano /etc/logrotate.d/backend
   ```
   
   Add configuration:
   ```
   /var/log/backend/*.log {
       daily
       missingok
       rotate 30
       compress
       notifempty
       create 644 www-data www-data
   }
   ```

#### Error Monitoring

1. **Sentry Integration**
   ```typescript
   // src/lib/monitoring/sentry.ts
   import * as Sentry from '@sentry/nextjs';

   Sentry.init({
     dsn: process.env.SENTRY_DSN,
     environment: process.env.NODE_ENV,
     tracesSampleRate: 1.0,
   });
   ```

2. **Custom Error Handling**
   ```typescript
   // src/lib/error-handler.ts
   export class AppError extends Error {
     constructor(
       public message: string,
       public statusCode: number = 500,
       public isOperational: boolean = true
     ) {
       super(message);
       this.name = this.constructor.name;
       Error.captureStackTrace(this, this.constructor);
     }
   }
   ```

### Backup Strategy

#### Database Backup

1. **Automated Backup Script**
   ```bash
   #!/bin/bash
   # backup-db.sh
   
   BACKUP_DIR="/var/backups/postgresql"
   DB_NAME="backend_prod"
   DATE=$(date +%Y%m%d_%H%M%S)
   
   mkdir -p $BACKUP_DIR
   
   pg_dump $DB_NAME | gzip > $BACKUP_DIR/backend_$DATE.sql.gz
   
   # Keep only last 30 days
   find $BACKUP_DIR -name "backend_*.sql.gz" -mtime +30 -delete
   ```

2. **Schedule Backup**
   ```bash
   sudo crontab -e
   ```
   
   Add line:
   ```
   0 2 * * * /path/to/backup-db.sh
   ```

#### Application Backup

1. **Code Backup**
   ```bash
   #!/bin/bash
   # backup-app.sh
   
   APP_DIR="/var/www/backend"
   BACKUP_DIR="/var/backups/application"
   DATE=$(date +%Y%m%d_%H%M%S)
   
   mkdir -p $BACKUP_DIR
   tar -czf $BACKUP_DIR/backend_$DATE.tar.gz -C $APP_DIR .
   
   # Keep only last 7 days
   find $BACKUP_DIR -name "backend_*.tar.gz" -mtime +7 -delete
   ```

### Security Hardening

#### Server Security

1. **Firewall Configuration**
   ```bash
   sudo ufw enable
   sudo ufw allow ssh
   sudo ufw allow 80
   sudo ufw allow 443
   sudo ufw deny 3000  # Block direct access to app
   ```

2. **Fail2Ban Configuration**
   ```bash
   sudo apt install fail2ban
   sudo nano /etc/fail2ban/jail.local
   ```
   
   Add configuration:
   ```
   [nginx-http-auth]
   enabled = true
   port = http,https
   logpath = /var/log/nginx/error.log
   ```

3. **SSL/TLS Hardening**
   ```nginx
   # Add to nginx configuration
   ssl_protocols TLSv1.2 TLSv1.3;
   ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512;
   ssl_prefer_server_ciphers off;
   ssl_session_cache shared:SSL:10m;
   ssl_session_timeout 10m;
   ```

### Performance Optimization

#### Application Optimization

1. **Node.js Optimization**
   ```bash
   # Set Node.js options
   export NODE_OPTIONS="--max-old-space-size=2048"
   ```

2. **Database Optimization**
   ```sql
   -- Create indexes for better performance
   CREATE INDEX idx_users_primary_email ON users(primary_email);
   CREATE INDEX idx_emails_user_id ON emails(user_id);
   CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
   ```

3. **Redis Optimization**
   ```
   # Redis configuration
   maxmemory 512mb
   maxmemory-policy allkeys-lru
   save 900 1
   save 300 10
   save 60 10000
   ```

### Scaling Considerations

#### Horizontal Scaling

1. **Load Balancer Configuration**
   ```nginx
   upstream backend {
       server 127.0.0.1:3000;
       server 127.0.0.1:3001;
       server 127.0.0.1:3002;
   }
   
   server {
       location / {
           proxy_pass http://backend;
       }
   }
   ```

2. **Session Management**
   ```typescript
   // Use Redis for session storage
   const sessionStore = new RedisStore({
     client: redis,
     prefix: 'sess:'
   });
   ```

#### Vertical Scaling

1. **Resource Monitoring**
   ```bash
   # Monitor system resources
   htop
   iotop
   nethogs
   ```

2. **Database Scaling**
   ```sql
   -- Read replicas for read-heavy workloads
   -- Connection pooling for better performance
   ```

### Troubleshooting

#### Common Issues

1. **Application Won't Start**
   ```bash
   # Check logs
   pm2 logs backend
   
   # Check environment variables
   pm2 show backend
   
   # Restart application
   pm2 restart backend
   ```

2. **Database Connection Issues**
   ```bash
   # Test database connection
   psql -h localhost -U backend_user -d backend_prod
   
   # Check PostgreSQL status
   sudo systemctl status postgresql
   ```

3. **Redis Connection Issues**
   ```bash
   # Test Redis connection
   redis-cli ping
   
   # Check Redis status
   sudo systemctl status redis-server
   ```

#### Performance Issues

1. **High CPU Usage**
   ```bash
   # Monitor CPU usage
   top -p $(pgrep node)
   
   # Check for memory leaks
   node --inspect app.js
   ```

2. **High Memory Usage**
   ```bash
   # Monitor memory usage
   free -h
   
   # Check for memory leaks
   pm2 monit
   ```

### Maintenance

#### Regular Maintenance

1. **Update Dependencies**
   ```bash
   npm audit
   npm update
   ```

2. **Database Maintenance**
   ```sql
   -- Analyze tables for better performance
   ANALYZE;
   
   -- Vacuum database
   VACUUM ANALYZE;
   ```

3. **Log Cleanup**
   ```bash
   # Clean old logs
   find /var/log/backend -name "*.log" -mtime +30 -delete
   ```

#### Monitoring

1. **Health Checks**
   ```bash
   # Check application health
   curl https://yourdomain.com/api/health
   
   # Check database health
   curl https://yourdomain.com/api/health/database
   ```

2. **Performance Monitoring**
   ```bash
   # Monitor response times
   curl -w "@curl-format.txt" -o /dev/null -s https://yourdomain.com/api/health
   ```

This comprehensive deployment guide ensures a robust, secure, and scalable production deployment of the React Native Backend.
