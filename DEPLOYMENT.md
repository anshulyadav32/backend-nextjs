# 🚀 Vercel Deployment Guide

## Prerequisites ✅
- [x] PostgreSQL database configured (Neon)
- [x] Prisma schema updated for PostgreSQL
- [x] Environment variables configured
- [x] Vercel CLI installed

## Deployment Steps

### 1. **Login to Vercel**
```bash
vercel login
```

### 2. **Deploy to Vercel**
```bash
# Deploy to preview
vercel

# Deploy to production
vercel --prod
```

### 3. **Set Environment Variables in Vercel Dashboard**

Go to your Vercel project dashboard and add these environment variables:

```env
DATABASE_URL=postgresql://neondb_owner:npg_2lhrQqzOYyN1@ep-shiny-wind-addiv7lw-pooler.c-2.us-east-1.aws.neon.tech/neondb?sslmode=require

NEXTAUTH_SECRET=your-super-secret-key-change-this-to-something-very-long-and-random

NEXTAUTH_URL=https://your-app-name.vercel.app

NODE_ENV=production
```

### 4. **Update NEXTAUTH_URL**
After deployment, update `NEXTAUTH_URL` with your actual Vercel domain.

### 5. **Database Setup**
```bash
# If needed, push schema to production database
npx prisma db push
```

## 🔧 Vercel Configuration

### `vercel.json`
```json
{
  "version": 2,
  "buildCommand": "npm run build",
  "devCommand": "npm run dev", 
  "installCommand": "npm install",
  "functions": {
    "app/api/**/*.js": {
      "maxDuration": 30
    }
  }
}
```

## 📊 Post-Deployment Checklist

- [ ] Set environment variables in Vercel dashboard
- [ ] Update NEXTAUTH_URL with production domain
- [ ] Test API endpoints
- [ ] Create admin user in production
- [ ] Verify authentication works

## 🛠️ Useful Commands

```bash
# Check deployment status
vercel ls

# View deployment logs
vercel logs

# Open project in browser
vercel open

# Remove deployment
vercel remove <deployment-url>
```

## 🔍 Troubleshooting

**Database Connection Issues:**
- Verify DATABASE_URL in Vercel dashboard
- Check Neon database is accessible
- Ensure SSL is enabled

**Authentication Issues:**
- Verify NEXTAUTH_SECRET is set
- Check NEXTAUTH_URL matches deployment URL
- Ensure all auth routes are working

**Build Issues:**
- Check build logs in Vercel dashboard
- Verify all dependencies are in package.json
- Test build locally with `npm run build`
