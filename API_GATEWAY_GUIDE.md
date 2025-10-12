# API Gateway Documentation

## Overview

The API Gateway is a comprehensive solution that provides load balancing, circuit breaking, rate limiting, security, and monitoring for your Next.js backend services. It acts as a single entry point for all API requests and intelligently routes them to the appropriate microservices.

## Features

### 🚀 Core Features
- **Load Balancing**: Round-robin, weighted, and least-connections strategies
- **Circuit Breaker**: Automatic failure detection and recovery
- **Rate Limiting**: Per-client request throttling
- **CORS Support**: Configurable cross-origin resource sharing
- **Security Headers**: Comprehensive security middleware
- **Request Logging**: Detailed request/response logging
- **Health Checks**: Service health monitoring
- **Request Routing**: Intelligent service routing

### 🔧 Middleware Stack
1. **CORS Middleware**: Handles cross-origin requests
2. **Security Middleware**: Adds security headers and input validation
3. **Rate Limiting**: Prevents abuse with configurable limits
4. **Load Balancer**: Distributes requests across service instances
5. **Circuit Breaker**: Prevents cascade failures
6. **Request Logger**: Tracks all requests for monitoring

## Configuration

### Environment Variables

```bash
# Gateway Configuration
GATEWAY_PORT=3000
GATEWAY_HOST=localhost

# CORS Configuration
CORS_ORIGIN=http://localhost:3000,http://localhost:3001

# Rate Limiting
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

# Logging
LOGGING_ENABLED=true
LOG_LEVEL=info
MAX_LOGS=1000

# Service URLs
AUTH_SERVICE_URL=http://localhost:3000/api/auth
USER_SERVICE_URL=http://localhost:3000/api/account
EMAIL_SERVICE_URL=http://localhost:3000/api/email
```

## API Endpoints

### Gateway Endpoints

#### Health Check
```http
GET /api/health
```
Returns the health status of the gateway and all services.

#### Gateway Info
```http
GET /api/gateway/info
```
Returns information about the gateway configuration and features.

#### Gateway Stats
```http
GET /api/gateway/stats
```
Returns detailed statistics about requests, services, and performance.

### Service Endpoints

All service endpoints are automatically routed through the gateway:

#### Authentication Service
```http
POST /api/gateway/auth/login
POST /api/gateway/auth/register
POST /api/gateway/auth/logout
GET  /api/gateway/auth/me
```

#### Account Service
```http
GET    /api/gateway/account/profile
PUT    /api/gateway/account/profile
DELETE /api/gateway/account/emails/[emailId]
POST   /api/gateway/account/emails/add
```

#### Email Service
```http
POST /api/gateway/email/send
GET  /api/gateway/email/templates
POST /api/gateway/email/verify
```

## Usage Examples

### Basic Request
```javascript
// All requests go through the gateway
const response = await fetch('/api/gateway/auth/login', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'password123'
  })
});
```

### With Authentication
```javascript
const response = await fetch('/api/gateway/account/profile', {
  method: 'GET',
  headers: {
    'Authorization': 'Bearer your-jwt-token',
    'Content-Type': 'application/json',
  }
});
```

## Monitoring and Observability

### Health Monitoring
The gateway provides comprehensive health monitoring:

```javascript
// Check gateway health
const health = await fetch('/api/health');
const healthData = await health.json();

console.log('Gateway Status:', healthData.status);
console.log('Services:', healthData.services);
```

### Statistics
Get detailed statistics about gateway performance:

```javascript
// Get gateway statistics
const stats = await fetch('/api/gateway/stats');
const statsData = await stats.json();

console.log('Request Stats:', statsData.requestStats);
console.log('Service Status:', statsData.serviceStatus);
console.log('Circuit Breakers:', statsData.circuitBreakers);
```

### Request Logs
Access request logs for debugging and monitoring:

```javascript
// Get recent logs
const logs = await fetch('/api/gateway/logs');
const logsData = await logs.json();

console.log('Recent Requests:', logsData);
```

## Load Balancing

The gateway supports multiple load balancing strategies:

### Round Robin (Default)
```bash
LOAD_BALANCER_STRATEGY=round-robin
```

### Weighted
```bash
LOAD_BALANCER_STRATEGY=weighted
```

### Least Connections
```bash
LOAD_BALANCER_STRATEGY=least-connections
```

## Circuit Breaker

The circuit breaker automatically opens when services fail:

### States
- **CLOSED**: Normal operation
- **OPEN**: Service unavailable, requests blocked
- **HALF_OPEN**: Testing if service recovered

### Configuration
```bash
CIRCUIT_BREAKER_FAILURE_THRESHOLD=5    # Failures before opening
CIRCUIT_BREAKER_TIMEOUT=60000          # Time before retry (ms)
CIRCUIT_BREAKER_SUCCESS_THRESHOLD=3    # Successes to close
```

## Rate Limiting

Prevent abuse with configurable rate limits:

```bash
RATE_LIMIT_WINDOW_MS=900000    # 15 minutes
RATE_LIMIT_MAX_REQUESTS=100    # Max requests per window
```

### Rate Limit Headers
The gateway includes rate limit information in response headers:

```http
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 2024-01-01T12:00:00Z
```

## Security Features

### Security Headers
The gateway automatically adds security headers:

```http
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Strict-Transport-Security: max-age=31536000
```

### CORS Configuration
```bash
CORS_ORIGIN=https://yourdomain.com,https://app.yourdomain.com
```

## Error Handling

The gateway provides comprehensive error handling:

### Service Unavailable
```json
{
  "error": "Service Unavailable",
  "message": "Authentication service is currently unavailable",
  "service": "auth"
}
```

### Rate Limit Exceeded
```json
{
  "error": "Too Many Requests",
  "message": "Rate limit exceeded. Please try again later.",
  "retryAfter": 60
}
```

### Circuit Breaker Open
```json
{
  "error": "Service Temporarily Unavailable",
  "message": "Circuit breaker is OPEN for service: auth",
  "retryAfter": 60
}
```

## Deployment

### Railway Deployment
The gateway is configured for Railway deployment with the existing `railway.json`:

```json
{
  "build": {
    "builder": "NIXPACKS"
  },
  "deploy": {
    "startCommand": "npm run start",
    "healthcheckPath": "/api/health",
    "healthcheckTimeout": 100,
    "restartPolicyType": "ON_FAILURE",
    "restartPolicyMaxRetries": 10
  }
}
```

### Environment Variables for Railway
```bash
# Add these to your Railway project variables
GATEWAY_PORT=3000
CORS_ORIGIN=https://yourdomain.railway.app
LOAD_BALANCER_ENABLED=true
CIRCUIT_BREAKER_ENABLED=true
LOGGING_ENABLED=true
```

## Development

### Local Development
```bash
# Start the development server
npm run dev

# The gateway will be available at
# http://localhost:3000/api/gateway/
```

### Testing
```bash
# Test health endpoint
curl http://localhost:3000/api/health

# Test gateway info
curl http://localhost:3000/api/gateway/info

# Test gateway stats
curl http://localhost:3000/api/gateway/stats
```

## Troubleshooting

### Common Issues

1. **Service Unavailable**
   - Check if services are running
   - Verify service URLs in configuration
   - Check circuit breaker status

2. **Rate Limit Exceeded**
   - Increase rate limit configuration
   - Check for client-side request loops
   - Monitor rate limit headers

3. **CORS Issues**
   - Verify CORS_ORIGIN configuration
   - Check frontend domain in allowed origins
   - Ensure credentials are properly configured

### Debug Commands
```bash
# Check gateway status
curl http://localhost:3000/api/gateway/stats

# Check service health
curl http://localhost:3000/api/health

# View recent logs
curl http://localhost:3000/api/gateway/logs
```

## Performance Optimization

### Caching
The gateway supports Redis caching for improved performance:

```bash
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your-password
```

### Connection Pooling
Configure service timeouts for optimal performance:

```bash
AUTH_SERVICE_TIMEOUT=10000
USER_SERVICE_TIMEOUT=10000
EMAIL_SERVICE_TIMEOUT=15000
```

## Security Best Practices

1. **Environment Variables**: Never commit secrets to version control
2. **Rate Limiting**: Configure appropriate limits for your use case
3. **CORS**: Restrict origins to known domains only
4. **Security Headers**: All security headers are automatically applied
5. **Circuit Breaker**: Prevents cascade failures and improves resilience

## Monitoring and Alerting

### Key Metrics to Monitor
- Request rate and response times
- Error rates by service
- Circuit breaker state changes
- Rate limit violations
- Service health status

### Recommended Alerts
- Service availability < 99%
- Error rate > 5%
- Response time > 2 seconds
- Circuit breaker state changes
- Rate limit violations

This API Gateway provides a robust, scalable, and secure foundation for your microservices architecture.
