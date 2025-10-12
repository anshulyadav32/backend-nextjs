import { z } from 'zod'

// Auth schemas
export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
})

export const loginPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
})

export const loginPasskeyOptionsSchema = z.object({
  email: z.string().email('Invalid email address').optional(),
})

export const verifyEmailSchema = z.object({
  token: z.string().min(1, 'Verification token is required'),
})

export const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
})

export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

// Account management schemas
export const addEmailSchema = z.object({
  email: z.string().email('Invalid email address'),
})

export const setPrimaryEmailSchema = z.object({
  emailId: z.string().min(1, 'Email ID is required'),
})

export const resendVerificationSchema = z.object({
  emailId: z.string().min(1, 'Email ID is required'),
})

export const renamePasskeySchema = z.object({
  name: z.string().min(1, 'Name is required'),
})

export const setPasswordSchema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
})

export const registerPasskeySchema = z.object({
  name: z.string().min(1, 'Device name is required'),
})
