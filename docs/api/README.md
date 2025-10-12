# API Reference

This document provides comprehensive documentation for all API endpoints in the React Native Backend.

## Base URL

- **Development**: `http://localhost:3000/api`
- **Production**: `https://your-domain.com/api`

## Authentication

Most endpoints require authentication using JWT tokens. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## Response Format

All API responses follow a consistent format:

### Success Response
```json
{
  "data": { ... },
  "message": "Success message",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Error Response
```json
{
  "error": "Error type",
  "message": "Human-readable error message",
  "details": { ... },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `429` - Too Many Requests
- `500` - Internal Server Error

## Rate Limiting

API endpoints are rate limited to prevent abuse:

- **Authentication endpoints**: 5 requests per 15 minutes per IP
- **General endpoints**: 100 requests per 15 minutes per IP
- **Account endpoints**: 50 requests per 15 minutes per user

Rate limit headers are included in responses:
- `X-RateLimit-Limit`: Maximum requests allowed
- `X-RateLimit-Remaining`: Remaining requests in current window
- `X-RateLimit-Reset`: Time when the rate limit resets

## Endpoints

### Authentication
- [POST /auth/register](./auth.md#post-authregister) - User registration
- [POST /auth/login/password](./auth.md#post-authloginpassword) - Password login
- [POST /auth/login/passkey](./auth.md#post-authloginpasskey) - WebAuthn login
- [POST /auth/logout](./auth.md#post-authlogout) - User logout
- [POST /auth/refresh](./auth.md#post-authrefresh) - Token refresh
- [POST /auth/forgot-password](./auth.md#post-authforgot-password) - Password reset request
- [POST /auth/reset-password](./auth.md#post-authreset-password) - Password reset
- [POST /auth/verify-email](./auth.md#post-authverify-email) - Email verification

### Account Management
- [GET /account/me](./account.md#get-accountme) - Get user profile
- [PUT /account/me](./account.md#put-accountme) - Update user profile
- [GET /account/emails](./account.md#get-accountemails) - List user emails
- [POST /account/emails/add](./account.md#post-accountemailsadd) - Add email address
- [POST /account/emails/verify](./account.md#post-accountemailsverify) - Verify email
- [POST /account/emails/set-primary](./account.md#post-accountemailsset-primary) - Set primary email
- [DELETE /account/emails/[emailId]](./account.md#delete-accountemailsemailid) - Remove email

### Passkeys
- [GET /account/passkeys](./account.md#get-accountpasskeys) - List user passkeys
- [POST /account/passkeys/register/options](./account.md#post-accountpasskeysregisteroptions) - Start passkey registration
- [POST /account/passkeys/register/verify](./account.md#post-accountpasskeysregisterverify) - Complete passkey registration
- [PUT /account/passkeys/[passkeyId]/rename](./account.md#put-accountpasskeyspasskeyidrename) - Rename passkey
- [DELETE /account/passkeys/[passkeyId]](./account.md#delete-accountpasskeyspasskeyid) - Remove passkey

### Password Management
- [POST /account/password/set](./account.md#post-accountpasswordset) - Set password
- [POST /account/password/change](./account.md#post-accountpasswordchange) - Change password
- [DELETE /account/password/remove](./account.md#delete-accountpasswordremove) - Remove password

### Two-Factor Authentication
- [POST /auth/advanced/2fa/setup](./auth.md#post-authadvanced2fasetup) - Setup 2FA
- [POST /auth/advanced/2fa/verify](./auth.md#post-authadvanced2faverify) - Verify 2FA
- [POST /auth/advanced/login](./auth.md#post-authadvancedlogin) - Advanced login with 2FA

### Gateway
- [GET /gateway/info](./gateway.md#get-gatewayinfo) - Gateway information
- [GET /gateway/stats](./gateway.md#get-gatewaystats) - Gateway statistics

### Health & Monitoring
- [GET /health](./health.md#get-health) - Health check
- [GET /](./health.md#get-) - API status

## Error Handling

### Common Error Types

#### Validation Errors (400)
```json
{
  "error": "Validation Error",
  "message": "Invalid input data",
  "details": [
    {
      "field": "email",
      "message": "Invalid email format"
    }
  ]
}
```

#### Authentication Errors (401)
```json
{
  "error": "Unauthorized",
  "message": "Invalid or expired token"
}
```

#### Authorization Errors (403)
```json
{
  "error": "Forbidden",
  "message": "Insufficient permissions"
}
```

#### Rate Limit Errors (429)
```json
{
  "error": "Too Many Requests",
  "message": "Rate limit exceeded",
  "retryAfter": 900
}
```

#### Server Errors (500)
```json
{
  "error": "Internal Server Error",
  "message": "An unexpected error occurred"
}
```

## Pagination

List endpoints support pagination using query parameters:

- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20, max: 100)
- `sort`: Sort field
- `order`: Sort order (`asc` or `desc`)

Example:
```
GET /api/account/emails?page=2&limit=10&sort=createdAt&order=desc
```

Response:
```json
{
  "data": [...],
  "pagination": {
    "page": 2,
    "limit": 10,
    "total": 50,
    "pages": 5,
    "hasNext": true,
    "hasPrev": true
  }
}
```

## Filtering & Searching

Many list endpoints support filtering and searching:

- `search`: Text search across relevant fields
- `filter`: Field-specific filters
- `dateFrom`: Start date filter
- `dateTo`: End date filter

Example:
```
GET /api/account/emails?search=test&filter[isVerified]=true&dateFrom=2024-01-01
```

## Webhooks

The API supports webhooks for real-time notifications:

### Supported Events
- `user.created` - New user registration
- `user.updated` - User profile updates
- `email.verified` - Email verification
- `password.changed` - Password changes
- `passkey.added` - Passkey registration
- `passkey.removed` - Passkey removal

### Webhook Payload
```json
{
  "id": "webhook-event-id",
  "event": "user.created",
  "userId": "user-id",
  "payload": {
    "user": { ... },
    "timestamp": "2024-01-01T00:00:00.000Z"
  },
  "status": "pending",
  "attempts": 0,
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

## SDK Examples

### JavaScript/TypeScript
```typescript
import { BackendAPI } from '@your-org/backend-sdk';

const api = new BackendAPI({
  baseURL: 'https://api.your-domain.com',
  apiKey: 'your-api-key'
});

// Login
const { accessToken, user } = await api.auth.login({
  email: 'user@example.com',
  password: 'password123'
});

// Get user profile
const profile = await api.account.getProfile();
```

### cURL Examples
```bash
# Login
curl -X POST https://api.your-domain.com/api/auth/login/password \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'

# Get profile (with auth)
curl -X GET https://api.your-domain.com/api/account/me \
  -H "Authorization: Bearer your-jwt-token"
```

## Testing

### Test Environment
- **Base URL**: `http://localhost:3000/api`
- **Test Database**: Separate test database
- **Mock Services**: Email and external services are mocked

### Test Data
Use the provided test fixtures and factories for consistent test data:

```typescript
import { createTestUser, createTestEmail } from '@/__tests__/fixtures';

const user = await createTestUser({
  email: 'test@example.com',
  firstName: 'Test',
  lastName: 'User'
});
```

## Changelog

### v1.0.0 (2024-01-01)
- Initial API release
- Authentication endpoints
- Account management
- Email verification
- Passkey support
- 2FA implementation

## Support

For API support and questions:
- **Documentation**: Check the relevant endpoint documentation
- **Issues**: Create a GitHub issue
- **Email**: api-support@your-domain.com
