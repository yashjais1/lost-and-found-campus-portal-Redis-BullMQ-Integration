import { Prisma, Role, User } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';

export class SlotService {
  private static async resolveCampusId(actor: User, campusId?: string) {
    if (campusId) {
      this.ensureAdminAccess(actor, campusId);
      return campusId;
    }

    if (actor.campusId) {
      this.ensureAdminAccess(actor, actor.campusId);
      return actor.campusId;
    }

    if (actor.role !== Role.SUPER_ADMIN) {
      throw new AppError('You do not have permission to manage slots for this campus', 403);
    }

    const existingCampus = await prisma.campus.findFirst({
      orderBy: { createdAt: 'asc' },
    });

    if (!existingCampus) {
      throw new AppError('Campus not found', 404);
    }

    return existingCampus.id;
  }

  private static ensureAdminAccess(actor: User, campusId: string) {
    if (actor.role === Role.SUPER_ADMIN) {
      return;
    }

    if (actor.role !== Role.ADMIN || !actor.campusId || actor.campusId !== campusId) {
      throw new AppError('You do not have permission to manage slots for this campus', 403);
    }
  }

  static async createSlot(
    actor: User,
    data: { startTime: string | Date; endTime: string | Date; capacity: number; campusId?: string; adminId: string }
  ) {
    const campusId = await this.resolveCampusId(actor, data.campusId);

    const campus = await prisma.campus.findUnique({ where: { id: campusId } });
    if (!campus) {
      throw new AppError('Campus not found', 404);
    }

    const startTime = new Date(data.startTime);
    const endTime = new Date(data.endTime);
    if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
      throw new AppError('Invalid slot date range', 400);
    }
    if (endTime <= startTime) {
      throw new AppError('Pickup slot end time must be after start time', 400);
    }
    if (startTime <= new Date()) {
      throw new AppError('Pickup slot must start in the future', 400);
    }

    return prisma.pickupSlot.create({
      data: {
        startTime,
        endTime,
        capacity: data.capacity,
        campusId,
        adminId: data.adminId,
        status: 'AVAILABLE',
      },
      include: {
        campus: true,
        admin: { select: { id: true, name: true, email: true } },
      },
    });
  }

  static getAvailableSlots(actor: User, campusId?: string) {
    const where: Prisma.PickupSlotWhereInput = {
      status: 'AVAILABLE',
      startTime: { gt: new Date() } // Only slots in the future
    };

    if (actor.role !== Role.SUPER_ADMIN && actor.campusId) {
      where.campusId = actor.campusId;
    } else if (campusId) {
      where.campusId = campusId;
    }

    return prisma.pickupSlot.findMany({
      where,
      orderBy: { startTime: 'asc' },
      include: {
        campus: true,
        admin: { select: { id: true, name: true, email: true } },
      }
    });
  }

  static async cancelSlot(actor: User, slotId: string) {
    const slot = await prisma.pickupSlot.findUnique({ where: { id: slotId } });
    if (!slot) {
      throw new AppError('Pickup slot not found', 404);
    }

    this.ensureAdminAccess(actor, slot.campusId);

    const activeClaims = await prisma.claimRequest.count({
      where: {
        pickupSlotId: slotId,
        status: { in: ['SLOT_SELECTED', 'COMPLETED'] },
      },
    });

    if (activeClaims > 0) {
      throw new AppError('Cannot cancel a slot that is already assigned to active claims', 409);
    }

    return prisma.pickupSlot.update({
      where: { id: slotId },
      data: { status: 'CANCELLED' },
      include: {
        campus: true,
        admin: { select: { id: true, name: true, email: true } },
      },
    });
  }
}
