import { Queue } from 'bullmq';
import { createBullMQConnection } from '../../cache/redis';
import { MATCHING_QUEUE_NAME, NOTIFICATION_QUEUE_NAME } from './queue.constants';

declare global {
  // eslint-disable-next-line no-var
  var __matching_queue__: Queue | undefined;
  // eslint-disable-next-line no-var
  var __notification_queue__: Queue | undefined;
}

const defaultJobOptions = {
  attempts: 3,
  backoff: {
    type: 'exponential' as const,
    delay: 1000,
  },
  removeOnComplete: 100,
  removeOnFail: 100,
};

const createQueue = (name: string) =>
  new Queue(name, {
    connection: createBullMQConnection(),
    defaultJobOptions,
  });

export const getMatchingQueue = () => {
  if (!global.__matching_queue__) {
    global.__matching_queue__ = createQueue(MATCHING_QUEUE_NAME);
  }

  return global.__matching_queue__;
};

export const getNotificationQueue = () => {
  if (!global.__notification_queue__) {
    global.__notification_queue__ = createQueue(NOTIFICATION_QUEUE_NAME);
  }

  return global.__notification_queue__;
};

export const closeApiQueues = async () => {
  await Promise.all([
    global.__matching_queue__?.close(),
    global.__notification_queue__?.close(),
  ]);

  global.__matching_queue__ = undefined;
  global.__notification_queue__ = undefined;
};
