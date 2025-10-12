import { redis } from './redis';

export class CacheService {
  private static instance: CacheService;
  private redis = redis;

  static getInstance(): CacheService {
    if (!CacheService.instance) {
      CacheService.instance = new CacheService();
    }
    return CacheService.instance;
  }

  // Session management
  async setSession(sessionId: string, data: any, ttl: number = 3600): Promise<void> {
    await this.redis.setex(`session:${sessionId}`, ttl, JSON.stringify(data));
  }

  async getSession(sessionId: string): Promise<any | null> {
    const data = await this.redis.get(`session:${sessionId}`);
    return data ? JSON.parse(data) : null;
  }

  async deleteSession(sessionId: string): Promise<void> {
    await this.redis.del(`session:${sessionId}`);
  }

  // Rate limiting
  async checkRateLimit(key: string, limit: number, window: number): Promise<{ allowed: boolean; remaining: number; resetTime: number }> {
    const now = Date.now();
    const windowStart = now - window;
    
    // Remove expired entries
    await this.redis.zremrangebyscore(`rate_limit:${key}`, 0, windowStart);
    
    // Count current requests
    const currentCount = await this.redis.zcard(`rate_limit:${key}`);
    
    if (currentCount >= limit) {
      const oldestRequest = await this.redis.zrange(`rate_limit:${key}`, 0, 0, 'WITHSCORES');
      const resetTime = oldestRequest.length > 0 ? parseInt(oldestRequest[1]) + window : now + window;
      
      return {
        allowed: false,
        remaining: 0,
        resetTime
      };
    }
    
    // Add current request
    await this.redis.zadd(`rate_limit:${key}`, now, `${now}-${Math.random()}`);
    await this.redis.expire(`rate_limit:${key}`, Math.ceil(window / 1000));
    
    return {
      allowed: true,
      remaining: limit - currentCount - 1,
      resetTime: now + window
    };
  }

  // Token blacklist
  async blacklistToken(tokenId: string, ttl: number = 86400): Promise<void> {
    await this.redis.setex(`blacklist:${tokenId}`, ttl, '1');
  }

  async isTokenBlacklisted(tokenId: string): Promise<boolean> {
    const result = await this.redis.get(`blacklist:${tokenId}`);
    return result !== null;
  }

  // User data caching
  async cacheUser(userId: string, userData: any, ttl: number = 1800): Promise<void> {
    await this.redis.setex(`user:${userId}`, ttl, JSON.stringify(userData));
  }

  async getCachedUser(userId: string): Promise<any | null> {
    const data = await this.redis.get(`user:${userId}`);
    return data ? JSON.parse(data) : null;
  }

  async invalidateUser(userId: string): Promise<void> {
    await this.redis.del(`user:${userId}`);
  }

  // Email verification tokens
  async setEmailToken(email: string, token: string, ttl: number = 3600): Promise<void> {
    await this.redis.setex(`email_token:${email}`, ttl, token);
  }

  async getEmailToken(email: string): Promise<string | null> {
    return await this.redis.get(`email_token:${email}`);
  }

  async deleteEmailToken(email: string): Promise<void> {
    await this.redis.del(`email_token:${email}`);
  }

  // Password reset tokens
  async setPasswordResetToken(email: string, token: string, ttl: number = 1800): Promise<void> {
    await this.redis.setex(`password_reset:${email}`, ttl, token);
  }

  async getPasswordResetToken(email: string): Promise<string | null> {
    return await this.redis.get(`password_reset:${email}`);
  }

  async deletePasswordResetToken(email: string): Promise<void> {
    await this.redis.del(`password_reset:${email}`);
  }

  // Generic cache operations
  async set(key: string, value: any, ttl?: number): Promise<void> {
    if (ttl) {
      await this.redis.setex(key, ttl, JSON.stringify(value));
    } else {
      await this.redis.set(key, JSON.stringify(value));
    }
  }

  async get(key: string): Promise<any | null> {
    const data = await this.redis.get(key);
    return data ? JSON.parse(data) : null;
  }

  async delete(key: string): Promise<void> {
    await this.redis.del(key);
  }

  async exists(key: string): Promise<boolean> {
    const result = await this.redis.exists(key);
    return result === 1;
  }

  // Clear all cache
  async clearAll(): Promise<void> {
    await this.redis.flushdb();
  }
}

export const cache = CacheService.getInstance();
