import { z } from 'zod';

/**
 * User registration schema
 */
export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
});

/**
 * User login schema
 */
export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

/**
 * Password change schema
 */
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

/**
 * Email verification schema
 */
export const verifyEmailSchema = z.object({
  token: z.string().min(1, 'Verification token is required'),
});

/**
 * Password reset request schema
 */
export const resetPasswordRequestSchema = z.object({
  email: z.string().email('Invalid email address'),
});

/**
 * Password reset schema
 */
export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

/**
 * 2FA setup schema
 */
export const setup2FASchema = z.object({
  password: z.string().min(1, 'Password is required'),
});

/**
 * 2FA verification schema
 */
export const verify2FASchema = z.object({
  token: z.string().min(6, '2FA token must be 6 digits').max(6, '2FA token must be 6 digits'),
});

/**
 * Passkey registration schema
 */
export const registerPasskeySchema = z.object({
  name: z.string().min(1, 'Passkey name is required'),
});

/**
 * Passkey authentication schema
 */
export const authenticatePasskeySchema = z.object({
  credentialId: z.string().min(1, 'Credential ID is required'),
});

/**
 * API key creation schema
 */
export const createApiKeySchema = z.object({
  name: z.string().min(1, 'API key name is required'),
  permissions: z.array(z.string()).optional(),
  expiresAt: z.string().datetime().optional(),
});

/**
 * Webhook event schema
 */
export const webhookEventSchema = z.object({
  event: z.string().min(1, 'Event type is required'),
  data: z.record(z.any()),
  timestamp: z.string().datetime(),
});

/**
 * Rate limit schema
 */
export const rateLimitSchema = z.object({
  identifier: z.string().min(1, 'Identifier is required'),
  limit: z.number().min(1, 'Limit must be at least 1'),
  windowMs: z.number().min(1000, 'Window must be at least 1 second'),
});

/**
 * Add email schema
 */
export const addEmailSchema = z.object({
  email: z.string().email('Invalid email address'),
});

/**
 * Forgot password schema
 */
export const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

/**
 * Login passkey options schema
 */
export const loginPasskeyOptionsSchema = z.object({
  email: z.string().email('Invalid email address'),
});

/**
 * Rename passkey schema
 */
export const renamePasskeySchema = z.object({
  name: z.string().min(1, 'Passkey name is required'),
});

/**
 * Resend verification schema
 */
export const resendVerificationSchema = z.object({
  email: z.string().email('Invalid email address'),
});

/**
 * Set password schema
 */
export const setPasswordSchema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

/**
 * Set primary email schema
 */
export const setPrimaryEmailSchema = z.object({
  email: z.string().email('Invalid email address'),
});

/**
 * Validate data against schema
 */
export function validateData<T>(schema: z.ZodSchema<T>, data: unknown): {
  success: boolean;
  data?: T;
  errors?: string[];
} {
  try {
    const result = schema.parse(data);
    return {
      success: true,
      data: result,
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        errors: error.errors.map(err => err.message),
      };
    }
    return {
      success: false,
      errors: ['Validation failed'],
    };
  }
}