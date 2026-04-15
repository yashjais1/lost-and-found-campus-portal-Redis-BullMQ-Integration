import IORedis, { Redis } from 'ioredis';
import { env } from '../../config/env';
import { logger } from '../../config/logger';

declare global {
  // eslint-disable-next-line no-var
  var __redis_command_client__: Redis | undefined;
}

const createRedisClient = () => {
  const client = new IORedis(env.REDIS_URL, {
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
    lazyConnect: true,
    connectTimeout: 3000,
    retryStrategy: () => null,
  });

  client.on('error', (error) => {
    logger.error('Redis client error', {
      error: error.message,
    });
  });

  return client;
};

export const redis = global.__redis_command_client__ || createRedisClient();

if (process.env.NODE_ENV !== 'production') {
  global.__redis_command_client__ = redis;
}

export const createBullMQConnection = () => {
  const client = new IORedis(env.REDIS_URL, {
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
    lazyConnect: true,
    connectTimeout: 3000,
    retryStrategy: () => null,
  });

  client.on('error', (error) => {
    logger.error('BullMQ Redis client error', {
      error: error.message,
    });
  });

  return client;
};

export const ensureRedisReady = async (serviceName: 'api' | 'worker') => {
  try {
    if (redis.status === 'wait') {
      await redis.connect();
    }

    await redis.ping();
    logger.info('Redis connection ready', {
      service: serviceName,
    });
  } catch (error) {
    redis.disconnect();
    logger.error('Failed to connect to Redis', {
      service: serviceName,
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
};

export const closeRedisConnection = async () => {
  if (redis.status !== 'end') {
    await redis.quit();
  }
};
