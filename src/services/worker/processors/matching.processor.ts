import { Job } from 'bullmq';
import { logger } from '../../../config/logger';
import { prisma } from '../../../config/prisma';
import { DomainEventType } from '../../api/events/event.types';
import { MatchingJobData } from '../../api/queues/queue.constants';
import { MatchingService } from '../../../modules/matching/matching.service';

export const processMatchingJob = async (job: Job<MatchingJobData>) => {
  logger.info('Worker processing job', {
    queue: job.queueName,
    eventType: job.name,
    jobId: job.id,
    payload: job.data,
  });

  switch (job.data.eventType) {
    case DomainEventType.LOST_REPORT_CREATED:
      await MatchingService.processStoredMatches(job.data.lostReportId);
      logger.info('Matching completed', {
        queue: job.queueName,
        eventType: job.name,
        jobId: job.id,
        lostReportId: job.data.lostReportId,
      });
      return;

    case DomainEventType.ITEM_REPORTED: {
      const item = await prisma.itemReport.findUnique({
        where: { id: job.data.itemReportId },
      });

      if (!item) {
        logger.warn('Matching source item not found', {
          jobId: job.id,
          itemReportId: job.data.itemReportId,
        });
        return;
      }

      const reports = await prisma.lostReport.findMany({
        where: {
          campusId: item.campusId,
          status: 'LOST',
        },
        select: { id: true },
      });

      for (const report of reports) {
        await MatchingService.processStoredMatches(report.id);
        logger.info('Matching completed', {
          queue: job.queueName,
          eventType: job.name,
          jobId: job.id,
          lostReportId: report.id,
          itemReportId: job.data.itemReportId,
        });
      }

      return;
    }
  }
};
