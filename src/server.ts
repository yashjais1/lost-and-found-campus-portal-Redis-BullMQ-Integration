import app from './app';
import { env } from './config/env';
import { logger } from './config/logger';
import { closeApiQueues } from './services/api/queues/queues';
import { closeRedisConnection, ensureRedisReady } from './services/cache/redis';

const startServer = async () => {
  try {
    await ensureRedisReady('api');

    const server = app.listen(Number(env.PORT), '0.0.0.0', () => {
      logger.info('Server started', {
        port: env.PORT,
      });
    });

    const shutdown = async () => {
      server.close(async () => {
        await closeApiQueues();
        await closeRedisConnection();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    logger.error('Failed to start server', {
      error: error instanceof Error ? error.message : String(error),
    });
    process.exit(1);
  }
};

startServer();
