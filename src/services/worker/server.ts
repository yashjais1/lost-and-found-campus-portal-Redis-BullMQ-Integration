import { Worker } from 'bullmq';
import { logger } from '../../config/logger';
import { ensureRedisReady, createBullMQConnection, closeRedisConnection } from '../cache/redis';
import { MATCHING_QUEUE_NAME, NOTIFICATION_QUEUE_NAME } from '../api/queues/queue.constants';
import { processMatchingJob } from './processors/matching.processor';
import { processNotificationJob } from './processors/notification.processor';

const startWorker = async () => {
  try {
    await ensureRedisReady('worker');

    const matchingWorker = new Worker(MATCHING_QUEUE_NAME, processMatchingJob, {
      connection: createBullMQConnection(),
    });

    const notificationWorker = new Worker(NOTIFICATION_QUEUE_NAME, processNotificationJob, {
      connection: createBullMQConnection(),
    });

    matchingWorker.on('failed', (job, error) => {
      logger.error('Worker job failed', {
        queue: MATCHING_QUEUE_NAME,
        jobId: job?.id,
        error: error.message,
      });
    });

    notificationWorker.on('failed', (job, error) => {
      logger.error('Worker job failed', {
        queue: NOTIFICATION_QUEUE_NAME,
        jobId: job?.id,
        error: error.message,
      });
    });

    logger.info('Worker service ready', {
      queues: [MATCHING_QUEUE_NAME, NOTIFICATION_QUEUE_NAME],
    });

    const shutdown = async () => {
      await Promise.all([
        matchingWorker.close(),
        notificationWorker.close(),
      ]);
      await closeRedisConnection();
      process.exit(0);
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    logger.error('Failed to start worker service', {
      error: error instanceof Error ? error.message : String(error),
    });
    process.exit(1);
  }
};

void startWorker();
