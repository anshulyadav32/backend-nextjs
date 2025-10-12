#!/bin/bash

# Railway Setup Script for Authentication System
echo "🚀 Setting up Railway deployment for Authentication System"

# Check if Railway CLI is installed
if ! command -v railway &> /dev/null; then
    echo "❌ Railway CLI not found. Installing..."
    npm install -g @railway/cli
fi

# Login to Railway
echo "🔐 Logging into Railway..."
railway login

# Initialize Railway project
echo "📦 Initializing Railway project..."
railway init

# Add PostgreSQL service
echo "🐘 Adding PostgreSQL service..."
railway add postgresql

# Add Redis service
echo "🔴 Adding Redis service..."
railway add redis

# Set environment variables
echo "⚙️ Setting environment variables..."

# Database
railway variables set DATABASE_URL="$DATABASE_URL"

# JWT Secrets
railway variables set JWT_ACCESS_SECRET="your-super-secret-access-key-change-in-production-$(openssl rand -hex 32)"
railway variables set JWT_REFRESH_SECRET="your-super-secret-refresh-key-change-in-production-$(openssl rand -hex 32)"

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

# Redis Configuration
railway variables set REDIS_HOST="$REDIS_HOST"
railway variables set REDIS_PORT="$REDIS_PORT"
railway variables set REDIS_PASSWORD="$REDIS_PASSWORD"

echo "✅ Railway setup complete!"
echo "🚀 Deploying to Railway..."
railway up

echo "📊 Running database migrations..."
railway run npx prisma migrate deploy

echo "🎉 Deployment complete!"
echo "🌐 Your app is available at: https://your-domain.railway.app"
