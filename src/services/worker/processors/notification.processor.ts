import { Job } from 'bullmq';
import { logger } from '../../../config/logger';
import { prisma } from '../../../config/prisma';
import { DomainEventType } from '../../api/events/event.types';
import { NotificationJobData } from '../../api/queues/queue.constants';

export const processNotificationJob = async (job: Job<NotificationJobData>) => {
  logger.info('Worker processing job', {
    queue: job.queueName,
    eventType: job.name,
    jobId: job.id,
    payload: job.data,
  });

  if (job.name === DomainEventType.CLAIM_CREATED) {
    const claim = await prisma.claimRequest.findUnique({
      where: { id: job.data.claimId },
      include: {
        itemReport: true,
      },
    });

    if (!claim) {
      logger.warn('Claim not found for notification job', {
        jobId: job.id,
        claimId: job.data.claimId,
      });
      return;
    }

    const recipients = await prisma.user.findMany({
      where: {
        role: { in: ['ADMIN', 'SUPER_ADMIN'] },
        OR: [
          { role: 'SUPER_ADMIN' },
          { campusId: claim.itemReport.campusId },
        ],
      },
      select: { id: true },
    });

    if (recipients.length > 0) {
      await prisma.notification.createMany({
        data: recipients.map((recipient) => ({
          userId: recipient.id,
          message: `New claim submitted for "${claim.itemReport.title}".`,
        })),
      });
    }

    return;
  }

  if (job.name === DomainEventType.CLAIM_APPROVED) {
    const claim = await prisma.claimRequest.findUnique({
      where: { id: job.data.claimId },
      include: {
        itemReport: true,
      },
    });

    if (!claim) {
      logger.warn('Claim not found for approval notification job', {
        jobId: job.id,
        claimId: job.data.claimId,
      });
      return;
    }

    await prisma.notification.create({
      data: {
        userId: claim.userId,
        message: `Your claim for "${claim.itemReport.title}" has been approved. An admin will assign your pickup slot soon.`,
      },
    });
  }
};
