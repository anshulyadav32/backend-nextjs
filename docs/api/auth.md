# Authentication API

This document covers all authentication-related endpoints including login, registration, password management, and two-factor authentication.

## POST /auth/register

Register a new user account.

### Request Body
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!",
  "firstName": "John",
  "lastName": "Doe"
}
```

### Validation Rules
- `email`: Valid email format, unique
- `password`: Minimum 8 characters, must contain uppercase, lowercase, number, and special character
- `firstName`: Required, 1-50 characters
- `lastName`: Required, 1-50 characters

### Response
```json
{
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "isEmailVerified": false,
    "createdAt": "2024-01-01T00:00:00.000Z"
  },
  "message": "Registration successful. Please verify your email."
}
```

### Status Codes
- `201` - Registration successful
- `400` - Validation error
- `409` - Email already exists
- `429` - Rate limit exceeded

## POST /auth/login/password

Authenticate user with email and password.

### Request Body
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!"
}
```

### Response
```json
{
  "accessToken": "jwt-access-token",
  "refreshToken": "jwt-refresh-token",
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "emails": [
      {
        "id": "email-id",
        "email": "user@example.com",
        "isVerified": true,
        "isPrimary": true
      }
    ]
  }
}
```

### Status Codes
- `200` - Login successful
- `400` - Invalid input
- `401` - Invalid credentials
- `401` - Email not verified
- `429` - Rate limit exceeded

## POST /auth/login/passkey

Authenticate user with WebAuthn passkey.

### Request Body
```json
{
  "email": "user@example.com"
}
```

### Response
```json
{
  "challenge": "webauthn-challenge",
  "options": {
    "challenge": "base64-challenge",
    "timeout": 60000,
    "rpId": "your-domain.com",
    "allowCredentials": [
      {
        "id": "passkey-id",
        "type": "public-key",
        "transports": ["internal", "usb", "nfc", "ble"]
      }
    ],
    "userVerification": "required"
  }
}
```

### Status Codes
- `200` - Challenge generated
- `400` - Invalid email
- `404` - User not found
- `404` - No passkeys registered

## POST /auth/login/passkey/verify

Complete WebAuthn authentication.

### Request Body
```json
{
  "email": "user@example.com",
  "response": {
    "id": "credential-id",
    "rawId": "base64-raw-id",
    "response": {
      "authenticatorData": "base64-auth-data",
      "clientDataJSON": "base64-client-data",
      "signature": "base64-signature",
      "userHandle": "base64-user-handle"
    },
    "type": "public-key"
  }
}
```

### Response
```json
{
  "accessToken": "jwt-access-token",
  "refreshToken": "jwt-refresh-token",
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe"
  }
}
```

### Status Codes
- `200` - Authentication successful
- `400` - Invalid response
- `401` - Authentication failed
- `404` - User not found

## POST /auth/logout

Logout user and invalidate tokens.

### Headers
```
Authorization: Bearer <access-token>
```

### Response
```json
{
  "message": "Logout successful"
}
```

### Status Codes
- `200` - Logout successful
- `401` - Invalid token

## POST /auth/refresh

Refresh access token using refresh token.

### Request Body
```json
{
  "refreshToken": "jwt-refresh-token"
}
```

### Response
```json
{
  "accessToken": "new-jwt-access-token",
  "refreshToken": "new-jwt-refresh-token",
  "expiresIn": 900
}
```

### Status Codes
- `200` - Token refreshed
- `401` - Invalid refresh token
- `401` - Refresh token expired

## POST /auth/forgot-password

Request password reset email.

### Request Body
```json
{
  "email": "user@example.com"
}
```

### Response
```json
{
  "message": "Password reset email sent if account exists"
}
```

### Status Codes
- `200` - Email sent (if account exists)
- `400` - Invalid email format
- `429` - Rate limit exceeded

## POST /auth/reset-password

Reset password using reset token.

### Request Body
```json
{
  "token": "reset-token",
  "password": "NewSecurePassword123!"
}
```

### Response
```json
{
  "message": "Password reset successful"
}
```

### Status Codes
- `200` - Password reset successful
- `400` - Invalid token or password
- `401` - Token expired

## POST /auth/verify-email

Verify email address using verification token.

### Request Body
```json
{
  "token": "verification-token"
}
```

### Response
```json
{
  "message": "Email verified successfully"
}
```

### Status Codes
- `200` - Email verified
- `400` - Invalid token
- `401` - Token expired

## POST /auth/advanced/2fa/setup

Setup two-factor authentication.

### Headers
```
Authorization: Bearer <access-token>
```

### Response
```json
{
  "secret": "2fa-secret",
  "qrCode": "data:image/png;base64,...",
  "backupCodes": [
    "backup-code-1",
    "backup-code-2",
    "backup-code-3"
  ]
}
```

### Status Codes
- `200` - 2FA setup initiated
- `401` - Authentication required
- `409` - 2FA already enabled

## POST /auth/advanced/2fa/verify

Verify 2FA setup with TOTP code.

### Headers
```
Authorization: Bearer <access-token>
```

### Request Body
```json
{
  "token": "123456"
}
```

### Response
```json
{
  "message": "2FA enabled successfully"
}
```

### Status Codes
- `200` - 2FA enabled
- `400` - Invalid token
- `401` - Authentication required
- `404` - 2FA setup not initiated

## POST /auth/advanced/login

Advanced login with optional 2FA.

### Request Body
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!",
  "totpCode": "123456"
}
```

### Response
```json
{
  "accessToken": "jwt-access-token",
  "refreshToken": "jwt-refresh-token",
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "is2FAEnabled": true
  },
  "requires2FA": false
}
```

### Status Codes
- `200` - Login successful
- `400` - Invalid input
- `401` - Invalid credentials
- `401` - 2FA required
- `429` - Rate limit exceeded

## Error Responses

### Validation Error (400)
```json
{
  "error": "Validation Error",
  "message": "Invalid input data",
  "details": [
    {
      "field": "password",
      "message": "Password must be at least 8 characters long"
    }
  ]
}
```

### Authentication Error (401)
```json
{
  "error": "Unauthorized",
  "message": "Invalid credentials"
}
```

### Rate Limit Error (429)
```json
{
  "error": "Too Many Requests",
  "message": "Rate limit exceeded",
  "retryAfter": 900
}
```

## Security Considerations

### Password Requirements
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character

### Rate Limiting
- **Login attempts**: 5 per 15 minutes per IP
- **Registration**: 3 per hour per IP
- **Password reset**: 3 per hour per email
- **2FA setup**: 5 per hour per user

### Token Security
- Access tokens expire in 15 minutes
- Refresh tokens expire in 7 days
- Tokens are stored securely in Redis
- All tokens are invalidated on logout

### 2FA Security
- TOTP codes expire in 30 seconds
- Backup codes are single-use
- 2FA can only be disabled with current 2FA code
- Failed 2FA attempts are rate limited

## Examples

### Complete Registration Flow
```bash
# 1. Register user
curl -X POST https://api.example.com/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePassword123!",
    "firstName": "John",
    "lastName": "Doe"
  }'

# 2. Verify email (using token from email)
curl -X POST https://api.example.com/api/auth/verify-email \
  -H "Content-Type: application/json" \
  -d '{"token": "verification-token"}'

# 3. Login
curl -X POST https://api.example.com/api/auth/login/password \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePassword123!"
  }'
```

### 2FA Setup Flow
```bash
# 1. Setup 2FA
curl -X POST https://api.example.com/api/auth/advanced/2fa/setup \
  -H "Authorization: Bearer <access-token>"

# 2. Verify 2FA setup
curl -X POST https://api.example.com/api/auth/advanced/2fa/verify \
  -H "Authorization: Bearer <access-token>" \
  -H "Content-Type: application/json" \
  -d '{"token": "123456"}'
```

### Passkey Registration Flow
```bash
# 1. Start passkey registration
curl -X POST https://api.example.com/api/account/passkeys/register/options \
  -H "Authorization: Bearer <access-token>"

# 2. Complete passkey registration
curl -X POST https://api.example.com/api/account/passkeys/register/verify \
  -H "Authorization: Bearer <access-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My Passkey",
    "response": { ... }
  }'
```
