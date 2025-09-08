# Build stage
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
RUN npx prisma generate
RUN npm run build

# Production stage
FROM node:20-alpine AS runtime

WORKDIR /app

# Copy necessary files for the app to run
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules ./node_modules

# Create .env file for production if needed
RUN echo "DATABASE_URL=\"file:./prisma/dev.db\"" > .env

EXPOSE 3001

ENV PORT=3001
ENV NODE_ENV=production

# Run the Next.js server
CMD ["npm", "run", "start"]
