import { DomainEventType } from '../events/event.types';

export const MATCHING_QUEUE_NAME = 'matching';
export const NOTIFICATION_QUEUE_NAME = 'notifications';

export type MatchingJobData =
  | {
      eventType: DomainEventType.LOST_REPORT_CREATED;
      lostReportId: string;
    }
  | {
      eventType: DomainEventType.ITEM_REPORTED;
      itemReportId: string;
    };

export type NotificationJobData =
  | {
      eventType: DomainEventType.CLAIM_CREATED;
      claimId: string;
    }
  | {
      eventType: DomainEventType.CLAIM_APPROVED;
      claimId: string;
    };
