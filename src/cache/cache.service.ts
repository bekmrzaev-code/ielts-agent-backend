import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as redis from 'redis';

@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);
  private client: redis.RedisClient;

  constructor(private configService: ConfigService) {
    const redisConfig = this.configService.get('redis');
    this.client = redis.createClient({
      host: redisConfig.host,
      port: redisConfig.port,
      password: redisConfig.password,
    });

    this.client.on('error', (err) => {
      this.logger.error(`Redis error: ${err.message}`);
    });

    this.client.on('connect', () => {
      this.logger.log('Connected to Redis');
    });
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const data = await new Promise<string | null>((resolve, reject) => {
        this.client.get(key, (err, data) => {
          if (err) reject(err);
          else resolve(data);
        });
      });

      if (!data) return null;
      return JSON.parse(data);
    } catch (err) {
      this.logger.warn(`Cache get failed for key ${key}: ${err.message}`);
      return null;
    }
  }

  async set<T>(key: string, value: T, ttl?: number): Promise<void> {
    try {
      const serialized = JSON.stringify(value);
      await new Promise<void>((resolve, reject) => {
        if (ttl) {
          this.client.setex(key, ttl, serialized, (err) => {
            if (err) reject(err);
            else resolve();
          });
        } else {
          this.client.set(key, serialized, (err) => {
            if (err) reject(err);
            else resolve();
          });
        }
      });
    } catch (err) {
      this.logger.warn(`Cache set failed for key ${key}: ${err.message}`);
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await new Promise<void>((resolve, reject) => {
        this.client.del(key, (err) => {
          if (err) reject(err);
          else resolve();
        });
      });
    } catch (err) {
      this.logger.warn(`Cache delete failed for key ${key}: ${err.message}`);
    }
  }

  async invalidatePattern(pattern: string): Promise<void> {
    try {
      await new Promise<void>((resolve, reject) => {
        this.client.keys(pattern, (err, keys) => {
          if (err) {
            reject(err);
            return;
          }

          if (keys.length === 0) {
            resolve();
            return;
          }

          this.client.del(...keys, (err) => {
            if (err) reject(err);
            else resolve();
          });
        });
      });
    } catch (err) {
      this.logger.warn(
        `Cache invalidation failed for pattern ${pattern}: ${err.message}`,
      );
    }
  }

  // Cache key generators for different entities
  static userProfileKey(userId: string): string {
    return `user:profile:${userId}`;
  }

  static essayStatsKey(userId: string): string {
    return `essay:stats:${userId}`;
  }

  static leaderboardKey(skillArea: string, period: string): string {
    return `leaderboard:${skillArea}:${period}`;
  }

  static userProgressKey(userId: string, week: string): string {
    return `progress:${userId}:${week}`;
  }

  static achievementsKey(userId: string): string {
    return `achievements:${userId}`;
  }
}
