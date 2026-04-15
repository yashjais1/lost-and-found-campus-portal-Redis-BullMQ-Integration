import { env } from '../../config/env';
import { redis } from './redis';

export class CacheService {
  static async get<T>(key: string) {
    const raw = await redis.get(key);
    if (!raw) {
      return null;
    }

    return JSON.parse(raw) as T;
  }

  static async set(key: string, value: unknown, ttlSeconds = env.CACHE_TTL_SECONDS) {
    await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  }

  static async del(key: string) {
    await redis.del(key);
  }

  static async delByPattern(pattern: string) {
    let cursor = '0';

    do {
      const [nextCursor, keys] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
      cursor = nextCursor;

      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } while (cursor !== '0');
  }
}
