import { Role } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';

interface UpdateUserRoleInput {
  userId: string;
  role: Role;
  campusId?: string;
}

export class UserService {
  static async getAllUsers(actor: { role: Role; campusId?: string | null }) {
    return prisma.user.findMany({
      where: actor.role === 'ADMIN' && actor.campusId ? { campusId: actor.campusId } : undefined,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        campusId: true,
        createdAt: true,
      }
    });
  }

  static async getUserById(actor: { id: string; role: Role; campusId?: string | null }, id: string) {
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        campusId: true,
        createdAt: true,
      }
    });

    if (!user) {
      return null;
    }

    if (actor.role === 'ADMIN' && actor.campusId && user.campusId !== actor.campusId) {
      throw new AppError('You do not have permission to view this user', 403);
    }

    if (actor.role === 'USER' && actor.id !== id) {
      throw new AppError('You do not have permission to view this user', 403);
    }

    return user;
  }

  static async updateUserRole({ userId, role, campusId }: UpdateUserRoleInput) {
    if (campusId) {
      const campus = await prisma.campus.findUnique({ where: { id: campusId } });
      if (!campus) {
        throw new AppError('Campus not found', 404);
      }
    }

    return prisma.user.update({
      where: { id: userId },
      data: {
        role,
        campusId: campusId ?? undefined,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        campusId: true,
        createdAt: true,
      },
    });
  }
}
