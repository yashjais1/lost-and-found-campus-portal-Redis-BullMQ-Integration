import { logger } from '../../../config/logger';
import { getNotificationQueue, getMatchingQueue } from '../queues/queues';
import { MATCHING_QUEUE_NAME, NOTIFICATION_QUEUE_NAME } from '../queues/queue.constants';
import { DomainEventType } from './event.types';

export class EventPublisher {
  static async publishLostReportCreated(lostReportId: string) {
    const job = await getMatchingQueue().add(DomainEventType.LOST_REPORT_CREATED, {
      eventType: DomainEventType.LOST_REPORT_CREATED,
      lostReportId,
    });

    logger.info('Job added to queue', {
      queue: MATCHING_QUEUE_NAME,
      eventType: DomainEventType.LOST_REPORT_CREATED,
      jobId: job.id,
      lostReportId,
    });
  }

  static async publishItemReported(itemReportId: string) {
    const job = await getMatchingQueue().add(DomainEventType.ITEM_REPORTED, {
      eventType: DomainEventType.ITEM_REPORTED,
      itemReportId,
    });

    logger.info('Job added to queue', {
      queue: MATCHING_QUEUE_NAME,
      eventType: DomainEventType.ITEM_REPORTED,
      jobId: job.id,
      itemReportId,
    });
  }

  static async publishClaimCreated(claimId: string) {
    const job = await getNotificationQueue().add(DomainEventType.CLAIM_CREATED, {
      eventType: DomainEventType.CLAIM_CREATED,
      claimId,
    });

    logger.info('Job added to queue', {
      queue: NOTIFICATION_QUEUE_NAME,
      eventType: DomainEventType.CLAIM_CREATED,
      jobId: job.id,
      claimId,
    });
  }

  static async publishClaimApproved(claimId: string) {
    const job = await getNotificationQueue().add(DomainEventType.CLAIM_APPROVED, {
      eventType: DomainEventType.CLAIM_APPROVED,
      claimId,
    });

    logger.info('Job added to queue', {
      queue: NOTIFICATION_QUEUE_NAME,
      eventType: DomainEventType.CLAIM_APPROVED,
      jobId: job.id,
      claimId,
    });
  }
}
