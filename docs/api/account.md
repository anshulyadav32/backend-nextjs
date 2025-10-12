# Account Management API

This document covers all account management endpoints including user profiles, email management, passkeys, and password operations.

## GET /account/me

Get the current user's profile information.

### Headers
```
Authorization: Bearer <access-token>
```

### Response
```json
{
  "user": {
    "id": "user-id",
    "primaryEmail": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "user",
    "isEmailVerified": true,
    "is2FAEnabled": false,
    "emails": [
      {
        "id": "email-id",
        "email": "user@example.com",
        "isVerified": true,
        "isPrimary": true
      }
    ],
    "hasPassword": true,
    "passkeys": [
      {
        "id": "passkey-id",
        "name": "My Passkey",
        "createdAt": "2024-01-01T00:00:00.000Z",
        "lastUsed": "2024-01-01T00:00:00.000Z"
      }
    ],
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### Status Codes
- `200` - Profile retrieved successfully
- `401` - Authentication required

## PUT /account/me

Update the current user's profile information.

### Headers
```
Authorization: Bearer <access-token>
```

### Request Body
```json
{
  "firstName": "John",
  "lastName": "Doe"
}
```

### Validation Rules
- `firstName`: Required, 1-50 characters
- `lastName`: Required, 1-50 characters

### Response
```json
{
  "user": {
    "id": "user-id",
    "primaryEmail": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "user",
    "isEmailVerified": true,
    "is2FAEnabled": false,
    "emails": [...],
    "hasPassword": true,
    "passkeys": [...],
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  },
  "message": "Profile updated successfully"
}
```

### Status Codes
- `200` - Profile updated successfully
- `400` - Validation error
- `401` - Authentication required

## GET /account/emails

Get all email addresses associated with the user's account.

### Headers
```
Authorization: Bearer <access-token>
```

### Response
```json
{
  "emails": [
    {
      "id": "email-id-1",
      "email": "user@example.com",
      "isVerified": true,
      "isPrimary": true,
      "createdAt": "2024-01-01T00:00:00.000Z"
    },
    {
      "id": "email-id-2",
      "email": "user.work@company.com",
      "isVerified": false,
      "isPrimary": false,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### Status Codes
- `200` - Emails retrieved successfully
- `401` - Authentication required

## POST /account/emails/add

Add a new email address to the user's account.

### Headers
```
Authorization: Bearer <access-token>
```

### Request Body
```json
{
  "email": "newemail@example.com"
}
```

### Validation Rules
- `email`: Valid email format, unique across all users

### Response
```json
{
  "email": {
    "id": "email-id",
    "email": "newemail@example.com",
    "isVerified": false,
    "isPrimary": false,
    "createdAt": "2024-01-01T00:00:00.000Z"
  },
  "message": "Email added successfully. Please verify your email address."
}
```

### Status Codes
- `201` - Email added successfully
- `400` - Validation error
- `401` - Authentication required
- `409` - Email already exists

## POST /account/emails/verify

Verify an email address using verification token.

### Headers
```
Authorization: Bearer <access-token>
```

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
- `200` - Email verified successfully
- `400` - Invalid token
- `401` - Authentication required
- `404` - Email not found

## POST /account/emails/set-primary

Set an email address as the primary email.

### Headers
```
Authorization: Bearer <access-token>
```

### Request Body
```json
{
  "emailId": "email-id"
}
```

### Response
```json
{
  "message": "Primary email updated successfully"
}
```

### Status Codes
- `200` - Primary email updated successfully
- `400` - Email not verified
- `401` - Authentication required
- `404` - Email not found

## DELETE /account/emails/[emailId]

Remove an email address from the user's account.

### Headers
```
Authorization: Bearer <access-token>
```

### Path Parameters
- `emailId`: The ID of the email to remove

### Response
```json
{
  "message": "Email removed successfully"
}
```

### Status Codes
- `200` - Email removed successfully
- `400` - Cannot remove primary email
- `401` - Authentication required
- `404` - Email not found

## GET /account/passkeys

Get all passkeys associated with the user's account.

### Headers
```
Authorization: Bearer <access-token>
```

### Response
```json
{
  "passkeys": [
    {
      "id": "passkey-id-1",
      "name": "My iPhone",
      "createdAt": "2024-01-01T00:00:00.000Z",
      "lastUsed": "2024-01-01T00:00:00.000Z"
    },
    {
      "id": "passkey-id-2",
      "name": "My Laptop",
      "createdAt": "2024-01-01T00:00:00.000Z",
      "lastUsed": null
    }
  ]
}
```

### Status Codes
- `200` - Passkeys retrieved successfully
- `401` - Authentication required

## POST /account/passkeys/register/options

Start the passkey registration process.

### Headers
```
Authorization: Bearer <access-token>
```

### Request Body
```json
{
  "name": "My New Passkey"
}
```

### Response
```json
{
  "challenge": "webauthn-challenge",
  "options": {
    "challenge": "base64-challenge",
    "rp": {
      "name": "Your App",
      "id": "your-domain.com"
    },
    "user": {
      "id": "user-id",
      "name": "user@example.com",
      "displayName": "John Doe"
    },
    "pubKeyCredParams": [
      {
        "type": "public-key",
        "alg": -7
      }
    ],
    "timeout": 60000,
    "attestation": "none"
  }
}
```

### Status Codes
- `200` - Registration options generated
- `401` - Authentication required

## POST /account/passkeys/register/verify

Complete the passkey registration process.

### Headers
```
Authorization: Bearer <access-token>
```

### Request Body
```json
{
  "name": "My New Passkey",
  "response": {
    "id": "credential-id",
    "rawId": "base64-raw-id",
    "response": {
      "attestationObject": "base64-attestation-object",
      "clientDataJSON": "base64-client-data"
    },
    "type": "public-key"
  }
}
```

### Response
```json
{
  "passkey": {
    "id": "passkey-id",
    "name": "My New Passkey",
    "createdAt": "2024-01-01T00:00:00.000Z"
  },
  "message": "Passkey registered successfully"
}
```

### Status Codes
- `201` - Passkey registered successfully
- `400` - Invalid registration response
- `401` - Authentication required
- `409` - Passkey already exists

## PUT /account/passkeys/[passkeyId]/rename

Rename an existing passkey.

### Headers
```
Authorization: Bearer <access-token>
```

### Path Parameters
- `passkeyId`: The ID of the passkey to rename

### Request Body
```json
{
  "name": "New Passkey Name"
}
```

### Response
```json
{
  "passkey": {
    "id": "passkey-id",
    "name": "New Passkey Name",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "lastUsed": "2024-01-01T00:00:00.000Z"
  },
  "message": "Passkey renamed successfully"
}
```

### Status Codes
- `200` - Passkey renamed successfully
- `400` - Validation error
- `401` - Authentication required
- `404` - Passkey not found

## DELETE /account/passkeys/[passkeyId]

Remove a passkey from the user's account.

### Headers
```
Authorization: Bearer <access-token>
```

### Path Parameters
- `passkeyId`: The ID of the passkey to remove

### Response
```json
{
  "message": "Passkey removed successfully"
}
```

### Status Codes
- `200` - Passkey removed successfully
- `401` - Authentication required
- `404` - Passkey not found

## POST /account/password/set

Set a password for the user's account (for users without a password).

### Headers
```
Authorization: Bearer <access-token>
```

### Request Body
```json
{
  "password": "NewSecurePassword123!"
}
```

### Validation Rules
- `password`: Minimum 8 characters, must contain uppercase, lowercase, number, and special character

### Response
```json
{
  "message": "Password set successfully"
}
```

### Status Codes
- `201` - Password set successfully
- `400` - Validation error
- `401` - Authentication required
- `409` - Password already exists

## POST /account/password/change

Change the user's password.

### Headers
```
Authorization: Bearer <access-token>
```

### Request Body
```json
{
  "currentPassword": "CurrentPassword123!",
  "newPassword": "NewSecurePassword123!"
}
```

### Validation Rules
- `currentPassword`: Current password for verification
- `newPassword`: Minimum 8 characters, must contain uppercase, lowercase, number, and special character

### Response
```json
{
  "message": "Password changed successfully"
}
```

### Status Codes
- `200` - Password changed successfully
- `400` - Validation error
- `401` - Authentication required
- `401` - Invalid current password

## DELETE /account/password/remove

Remove the password from the user's account (user must have passkeys or other authentication methods).

### Headers
```
Authorization: Bearer <access-token>
```

### Request Body
```json
{
  "password": "CurrentPassword123!"
}
```

### Response
```json
{
  "message": "Password removed successfully"
}
```

### Status Codes
- `200` - Password removed successfully
- `400` - Cannot remove password (no alternative auth methods)
- `401` - Authentication required
- `401` - Invalid password

## Error Responses

### Validation Error (400)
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

### Authentication Error (401)
```json
{
  "error": "Unauthorized",
  "message": "Authentication required"
}
```

### Not Found Error (404)
```json
{
  "error": "Not Found",
  "message": "Email not found"
}
```

### Conflict Error (409)
```json
{
  "error": "Conflict",
  "message": "Email already exists"
}
```

## Security Considerations

### Email Management
- Users can have multiple email addresses
- Only one email can be primary
- Primary email cannot be removed
- All emails must be verified before use

### Passkey Management
- Users can have multiple passkeys
- Passkeys are device-specific
- Passkey names are user-defined
- Passkeys can be removed individually

### Password Management
- Passwords are hashed using bcrypt
- Minimum password requirements enforced
- Password changes require current password verification
- Passwords can only be removed if alternative auth methods exist

## Examples

### Complete Email Management Flow
```bash
# 1. Add new email
curl -X POST https://api.example.com/api/account/emails/add \
  -H "Authorization: Bearer <access-token>" \
  -H "Content-Type: application/json" \
  -d '{"email": "work@company.com"}'

# 2. Verify email (using token from email)
curl -X POST https://api.example.com/api/account/emails/verify \
  -H "Authorization: Bearer <access-token>" \
  -H "Content-Type: application/json" \
  -d '{"token": "verification-token"}'

# 3. Set as primary email
curl -X POST https://api.example.com/api/account/emails/set-primary \
  -H "Authorization: Bearer <access-token>" \
  -H "Content-Type: application/json" \
  -d '{"emailId": "email-id"}'
```

### Passkey Registration Flow
```bash
# 1. Start passkey registration
curl -X POST https://api.example.com/api/account/passkeys/register/options \
  -H "Authorization: Bearer <access-token>" \
  -H "Content-Type: application/json" \
  -d '{"name": "My iPhone"}'

# 2. Complete passkey registration
curl -X POST https://api.example.com/api/account/passkeys/register/verify \
  -H "Authorization: Bearer <access-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My iPhone",
    "response": { ... }
  }'
```

### Password Management Flow
```bash
# 1. Change password
curl -X POST https://api.example.com/api/account/password/change \
  -H "Authorization: Bearer <access-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "currentPassword": "OldPassword123!",
    "newPassword": "NewPassword123!"
  }'

# 2. Remove password (if passkeys exist)
curl -X DELETE https://api.example.com/api/account/password/remove \
  -H "Authorization: Bearer <access-token>" \
  -H "Content-Type: application/json" \
  -d '{"password": "CurrentPassword123!"}'
```
