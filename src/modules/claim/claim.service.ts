import { ClaimStatus, Prisma, Role, User } from '@prisma/client';
import { logger } from '../../config/logger';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';

export class ClaimService {
  private static readonly SLOT_ASSIGNMENT_RETRY_LIMIT = 3;

  private static includeConfig = {
    user: { select: { id: true, name: true, email: true, campusId: true, role: true } },
    lostReport: {
      include: {
        campus: true,
        category: true,
        location: true,
      },
    },
    itemReport: {
      include: {
        campus: true,
        category: true,
        location: true,
        reporter: { select: { id: true, name: true, email: true } },
      },
    },
    matchCandidate: true,
    pickupSlot: {
      include: {
        campus: true,
      },
    },
    reviewedBy: { select: { id: true, name: true, email: true } },
    slotAssignedBy: { select: { id: true, name: true, email: true } },
    handoverRecord: true,
  } as const;

  private static ensureAdminAccess(actor: User, campusId: string) {
    if (actor.role === Role.SUPER_ADMIN) {
      return;
    }

    if (actor.role !== Role.ADMIN || !actor.campusId || actor.campusId !== campusId) {
      throw new AppError('You do not have permission to manage this claim', 403);
    }
  }

  private static isRetryableTransactionError(error: unknown) {
    return error instanceof Prisma.PrismaClientKnownRequestError
      && (error.code === 'P2034' || /write conflict|deadlock/i.test(error.message));
  }

  static async createClaim(
    actor: User,
    lostReportId: string,
    matchCandidateId: string,
    verificationAnswer: string
  ) {
    if (actor.role !== Role.USER) {
      throw new AppError('Only users can create claim requests', 403);
    }

    const lostReport = await prisma.lostReport.findFirst({
      where: { id: lostReportId, userId: actor.id },
    });

    if (!lostReport) {
      throw new AppError('Lost report not found', 404);
    }

    const activeClaimForReport = await prisma.claimRequest.findFirst({
      where: {
        lostReportId,
        status: { in: ['SUBMITTED', 'APPROVED', 'SLOT_SELECTED', 'COMPLETED'] },
      },
    });

    if (activeClaimForReport) {
      throw new AppError('This lost report already has an active claim workflow', 409);
    }

    if (lostReport.status !== 'LOST') {
      throw new AppError('Lost report is not eligible for claiming', 409);
    }

    const matchCandidate = await prisma.matchCandidate.findUnique({
      where: { id: matchCandidateId },
      include: {
        itemReport: true,
      },
    });

    if (!matchCandidate || matchCandidate.lostReportId !== lostReportId) {
      throw new AppError('Match candidate not found for this lost report', 404);
    }

    if (matchCandidate.status !== 'PENDING') {
      throw new AppError('This match is no longer available for claiming', 409);
    }

    if (matchCandidate.itemReport.status !== 'AVAILABLE') {
      throw new AppError('This item is no longer available for claiming', 409);
    }

    const existingClaimForPair = await prisma.claimRequest.findFirst({
      where: {
        lostReportId,
        itemReportId: matchCandidate.itemReportId,
        status: { in: ['SUBMITTED', 'APPROVED', 'SLOT_SELECTED', 'COMPLETED'] },
      },
    });

    if (existingClaimForPair) {
      throw new AppError('An active claim already exists for this lost item match', 409);
    }

    const claim = await prisma.claimRequest.create({
      data: {
        userId: actor.id,
        lostReportId,
        itemReportId: matchCandidate.itemReportId,
        matchCandidateId,
        verificationAnswer,
        status: 'SUBMITTED',
      },
      include: this.includeConfig,
    });

    logger.info('Claim created', {
      claimId: claim.id,
      lostReportId,
      itemReportId: matchCandidate.itemReportId,
      userId: actor.id,
    });

    return claim;
  }

  static getClaims(actor: User, status?: ClaimStatus) {
    return prisma.claimRequest.findMany({
      where: {
        ...(actor.role === Role.ADMIN && actor.campusId
          ? { itemReport: { campusId: actor.campusId } }
          : actor.role === Role.USER
            ? { userId: actor.id }
            : {}),
        ...(status ? { status } : {}),
      },
      include: this.includeConfig,
      orderBy: { createdAt: 'desc' },
    });
  }

  static async getClaimById(actor: User, id: string) {
    const claim = await prisma.claimRequest.findUnique({
      where: { id },
      include: this.includeConfig,
    });

    if (!claim) {
      return null;
    }

    if (actor.role === Role.USER && claim.userId !== actor.id) {
      throw new AppError('Forbidden access to claim', 403);
    }

    if (actor.role === Role.ADMIN && actor.campusId && claim.itemReport.campusId !== actor.campusId) {
      throw new AppError('Forbidden access to claim', 403);
    }

    return claim;
  }

  static async updateClaimStatus(
    actor: User,
    id: string,
    status: 'APPROVED' | 'REJECTED',
    reviewNotes?: string
  ) {
    const claim = await prisma.claimRequest.findUnique({
      where: { id },
      include: {
        itemReport: true,
        lostReport: true,
      },
    });

    if (!claim) {
      throw new AppError('Claim not found', 404);
    }

    this.ensureAdminAccess(actor, claim.itemReport.campusId);

    if (claim.status !== 'SUBMITTED') {
      throw new AppError('Only submitted claims can be reviewed', 409);
    }

    return prisma.$transaction(async (tx) => {
      if (status === 'APPROVED') {
        const conflictingClaimForItem = await tx.claimRequest.findFirst({
          where: {
            itemReportId: claim.itemReportId,
            id: { not: claim.id },
            status: { in: ['APPROVED', 'SLOT_SELECTED', 'COMPLETED'] },
          },
        });

        if (conflictingClaimForItem) {
          throw new AppError('Another active claim already controls this item', 409);
        }

        const conflictingClaimForLostReport = await tx.claimRequest.findFirst({
          where: {
            lostReportId: claim.lostReportId,
            id: { not: claim.id },
            status: { in: ['APPROVED', 'SLOT_SELECTED', 'COMPLETED'] },
          },
        });

        if (conflictingClaimForLostReport) {
          throw new AppError('This lost report already has another active claim workflow', 409);
        }

        const freshItem = await tx.itemReport.findUnique({ where: { id: claim.itemReportId } });
        if (!freshItem || freshItem.status !== 'AVAILABLE') {
          throw new AppError('This item is no longer available for approval', 409);
        }
      }

      const updatedClaim = await tx.claimRequest.update({
        where: { id },
        data: {
          status,
          reviewNotes,
          reviewedAt: new Date(),
          reviewedById: actor.id,
          approvedAt: status === 'APPROVED' ? new Date() : null,
        },
        include: this.includeConfig,
      });

      const message = status === 'REJECTED'
        ? `Your claim for "${updatedClaim.itemReport.title}" was rejected.`
        : null;

      if (status === 'APPROVED') {
        await tx.itemReport.update({
          where: { id: claim.itemReportId },
          data: { status: 'CLAIMED' },
        });

        await tx.lostReport.update({
          where: { id: claim.lostReportId },
          data: { status: 'FOUND' },
        });

        if (claim.matchCandidateId) {
          await tx.matchCandidate.update({
            where: { id: claim.matchCandidateId },
            data: { status: 'APPROVED' },
          });
        }

        const competingClaims = await tx.claimRequest.findMany({
          where: {
            OR: [
              { itemReportId: claim.itemReportId },
              { lostReportId: claim.lostReportId },
            ],
            id: { not: claim.id },
            status: 'SUBMITTED',
          },
          select: { id: true, userId: true, matchCandidateId: true },
        });

        if (competingClaims.length > 0) {
          await tx.claimRequest.updateMany({
            where: { id: { in: competingClaims.map(entry => entry.id) } },
            data: {
              status: 'REJECTED',
              reviewNotes: 'Another claim was approved for this item.',
              reviewedAt: new Date(),
              reviewedById: actor.id,
            },
          });

          const rejectedMatchIds = competingClaims
            .map(entry => entry.matchCandidateId)
            .filter((entry): entry is string => Boolean(entry));

          if (rejectedMatchIds.length > 0) {
            await tx.matchCandidate.updateMany({
              where: { id: { in: rejectedMatchIds } },
              data: { status: 'REJECTED' },
            });
          }

          await tx.notification.createMany({
            data: competingClaims.map(entry => ({
              userId: entry.userId,
              message: `Your claim for "${updatedClaim.itemReport.title}" was closed because another claim was approved first.`,
            })),
          });
        }
      } else if (claim.matchCandidateId) {
        await tx.matchCandidate.update({
          where: { id: claim.matchCandidateId },
          data: { status: 'REJECTED' },
        });

        await tx.lostReport.update({
          where: { id: claim.lostReportId },
          data: { status: 'LOST' },
        });
      }

      if (message) {
        await tx.notification.create({
          data: { userId: claim.userId, message }
        });
      }

      return updatedClaim;
    });
  }

  static async assignSlot(claimId: string, actor: User, pickupSlotId: string) {
    for (let attempt = 1; attempt <= this.SLOT_ASSIGNMENT_RETRY_LIMIT; attempt += 1) {
      try {
        return await prisma.$transaction(async (tx) => {
          const claim = await tx.claimRequest.findUnique({
            where: { id: claimId },
            include: {
              itemReport: true,
              user: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          });

          if (!claim) {
            throw new AppError('Claim not found', 404);
          }

          this.ensureAdminAccess(actor, claim.itemReport.campusId);

          if (claim.status !== 'APPROVED') {
            throw new AppError('Only approved claims can be assigned a pickup slot', 409);
          }
          if (claim.pickupSlotId) {
            throw new AppError('A pickup slot has already been assigned to this claim', 409);
          }

          const slot = await tx.pickupSlot.findUnique({ where: { id: pickupSlotId } });
          if (!slot) {
            throw new AppError('Pickup slot not found', 404);
          }
          if (slot.campusId !== claim.itemReport.campusId) {
            throw new AppError('Pickup slot campus does not match the claim campus', 409);
          }
          if (slot.startTime <= new Date()) {
            throw new AppError('Pickup slot must be scheduled in the future', 409);
          }

          const reservedSlot = await tx.pickupSlot.updateMany({
            where: {
              id: pickupSlotId,
              campusId: claim.itemReport.campusId,
              status: 'AVAILABLE',
              bookedCount: { lt: slot.capacity },
              startTime: { gt: new Date() },
            },
            data: {
              bookedCount: { increment: 1 },
            },
          });

          if (reservedSlot.count === 0) {
            throw new AppError('Pickup slot is currently full or unavailable', 409);
          }

          const claimAssignment = await tx.claimRequest.updateMany({
            where: {
              id: claimId,
              status: 'APPROVED',
            },
            data: {
              pickupSlotId,
              status: 'SLOT_SELECTED',
              slotAssignedAt: new Date(),
              slotAssignedById: actor.id,
            },
          });

          if (claimAssignment.count === 0) {
            throw new AppError('Claim is no longer eligible for slot assignment', 409);
          }

          const updatedSlot = await tx.pickupSlot.findUnique({
            where: { id: pickupSlotId },
          });

          if (!updatedSlot) {
            throw new AppError('Pickup slot not found after reservation', 404);
          }

          if (updatedSlot.bookedCount >= updatedSlot.capacity && updatedSlot.status !== 'FULL') {
            await tx.pickupSlot.update({
              where: { id: pickupSlotId },
              data: { status: 'FULL' },
            });
          }

          const updatedClaim = await tx.claimRequest.findUnique({
            where: { id: claimId },
            include: this.includeConfig,
          });

          if (!updatedClaim) {
            throw new AppError('Claim not found after slot selection', 404);
          }

          await tx.notification.create({
            data: {
              userId: claim.userId,
              message: `Your pickup slot for "${updatedClaim.itemReport.title}" is scheduled for ${updatedSlot.startTime.toLocaleString()}.`
            }
          });

          logger.info('Slot assigned', {
            claimId: updatedClaim.id,
            pickupSlotId,
            assignedById: actor.id,
            userId: claim.userId,
          });

          return updatedClaim;
        });
      } catch (error) {
        if (this.isRetryableTransactionError(error) && attempt < this.SLOT_ASSIGNMENT_RETRY_LIMIT) {
          continue;
        }

        if (this.isRetryableTransactionError(error)) {
          throw new AppError('Pickup slot reservation conflicted with another assignment. Please try again.', 409);
        }

        throw error;
      }
    }

    throw new AppError('Pickup slot reservation conflicted with another assignment. Please try again.', 409);
  }

  static async selectSlot(claimId: string, actor: User, pickupSlotId: string) {
    return this.assignSlot(claimId, actor, pickupSlotId);
  }
}
