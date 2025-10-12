import { createClient, RedisClientType } from 'redis';

let redisClient: RedisClientType | null = null;

/**
 * Get Redis client instance
 */
export async function getRedisClient(): Promise<RedisClientType> {
  if (!redisClient) {
    redisClient = createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379'
    });
    
    redisClient.on('error', (err) => {
      console.error('Redis Client Error:', err);
    });
    
    await redisClient.connect();
  }
  
  return redisClient;
}

/**
 * Redis operations
 */
export const redis = {
  /**
   * Get value from Redis
   */
  async get(key: string): Promise<string | null> {
    try {
      const client = await getRedisClient();
      return await client.get(key);
    } catch (error) {
      console.error('Redis get error:', error);
      return null;
    }
  },

  /**
   * Set value in Redis
   */
  async set(key: string, value: string, ttl?: number): Promise<boolean> {
    try {
      const client = await getRedisClient();
      if (ttl) {
        await client.setEx(key, ttl, value);
      } else {
        await client.set(key, value);
      }
      return true;
    } catch (error) {
      console.error('Redis set error:', error);
      return false;
    }
  },

  /**
   * Delete value from Redis
   */
  async del(key: string): Promise<boolean> {
    try {
      const client = await getRedisClient();
      await client.del(key);
      return true;
    } catch (error) {
      console.error('Redis delete error:', error);
      return false;
    }
  },

  /**
   * Increment counter
   */
  async incr(key: string): Promise<number> {
    try {
      const client = await getRedisClient();
      return await client.incr(key);
    } catch (error) {
      console.error('Redis increment error:', error);
      return 0;
    }
  },

  /**
   * Set expiration
   */
  async expire(key: string, seconds: number): Promise<boolean> {
    try {
      const client = await getRedisClient();
      await client.expire(key, seconds);
      return true;
    } catch (error) {
      console.error('Redis expire error:', error);
      return false;
    }
  }
};

export default redis;