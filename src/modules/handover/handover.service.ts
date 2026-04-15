import { Role, User } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';

export class HandoverService {
  private static ensureAdminAccess(actor: User, campusId: string) {
    if (actor.role === Role.SUPER_ADMIN) {
      return;
    }

    if (actor.role !== Role.ADMIN || !actor.campusId || actor.campusId !== campusId) {
      throw new AppError('You do not have permission to hand over items for this campus', 403);
    }
  }

  static async processHandover(
    actor: User,
    claimId: string,
    payload: { notes?: string; signatureUrl?: string }
  ) {
    return prisma.$transaction(async (tx) => {
      const claim = await tx.claimRequest.findUnique({
        where: { id: claimId },
        include: {
          itemReport: true,
          lostReport: true,
          pickupSlot: true,
          handoverRecord: true,
        },
      });
      
      if (!claim) {
        throw new AppError('Claim not found', 404);
      }

      this.ensureAdminAccess(actor, claim.itemReport.campusId);

      if (claim.status !== 'SLOT_SELECTED') {
        throw new AppError('Only claims with an assigned pickup slot can be completed', 409);
      }

      if (!claim.pickupSlotId || !claim.pickupSlot) {
        throw new AppError('Claim does not have a valid assigned pickup slot', 409);
      }

      if (claim.handoverRecord) {
        throw new AppError('This claim has already been handed over', 409);
      }

      const handover = await tx.handoverRecord.create({
        data: {
          claimRequestId: claim.id,
          itemReportId: claim.itemReportId,
          adminId: actor.id,
          userId: claim.userId,
          notes: payload.notes,
          signatureUrl: payload.signatureUrl,
        },
        include: {
          claimRequest: true,
          itemReport: true,
          admin: { select: { id: true, name: true, email: true } },
          user: { select: { id: true, name: true, email: true } },
        },
      });

      await tx.claimRequest.update({
        where: { id: claim.id },
        data: {
          status: 'COMPLETED',
          completedAt: new Date(),
        },
      });

      await tx.itemReport.update({
        where: { id: claim.itemReportId },
        data: { status: 'HANDED_OVER' }
      });

      await tx.lostReport.update({
        where: { id: claim.lostReportId },
        data: { status: 'CLOSED' }
      });

      await tx.notification.create({
        data: {
          userId: claim.userId,
          message: `Your item "${claim.itemReport.title}" has been handed over successfully.`
        }
      });

      return handover;
    });
  }
}
