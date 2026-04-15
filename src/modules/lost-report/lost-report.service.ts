import { Prisma, Role, User } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';

type CreateLostReportInput = {
  title?: string;
  description: string;
  color?: string;
  brand?: string;
  dateLost: string | Date;
  images?: string[];
  campusId?: string;
  categoryId?: string;
  category?: string;
  locationId?: string;
  location?: string;
  userId: string;
};

export class LostReportService {
  private static async resolveCampusId(actor: User, campusId?: string) {
    if (campusId) {
      return campusId;
    }

    if (actor.campusId) {
      return actor.campusId;
    }

    const existingCampus = await prisma.campus.findFirst({
      orderBy: { createdAt: 'asc' },
    });

    if (existingCampus) {
      return existingCampus.id;
    }

    const createdCampus = await prisma.campus.create({
      data: { name: 'Main Campus' },
    });

    return createdCampus.id;
  }

  private static async resolveCategory(campusId: string, categoryId?: string, categoryName?: string) {
    if (categoryId) {
      const category = await prisma.category.findUnique({ where: { id: categoryId } });
      if (!category || category.campusId !== campusId) {
        throw new AppError('Category not found for the selected campus', 404);
      }

      return category;
    }

    const normalizedName = categoryName?.trim();
    if (!normalizedName) {
      throw new AppError('Category is required', 400);
    }

    const existingCategory = await prisma.category.findFirst({
      where: {
        campusId,
        name: { equals: normalizedName, mode: 'insensitive' },
      },
    });

    if (existingCategory) {
      return existingCategory;
    }

    return prisma.category.create({
      data: {
        campusId,
        name: normalizedName,
      },
    });
  }

  private static async resolveLocation(campusId: string, locationId?: string, locationName?: string) {
    if (locationId) {
      const location = await prisma.location.findUnique({ where: { id: locationId } });
      if (!location || location.campusId !== campusId) {
        throw new AppError('Location not found for the selected campus', 404);
      }

      return location;
    }

    const normalizedName = locationName?.trim();
    if (!normalizedName) {
      throw new AppError('Location is required', 400);
    }

    const existingLocation = await prisma.location.findFirst({
      where: {
        campusId,
        name: { equals: normalizedName, mode: 'insensitive' },
      },
    });

    if (existingLocation) {
      return existingLocation;
    }

    return prisma.location.create({
      data: {
        campusId,
        name: normalizedName,
      },
    });
  }

  private static buildTitle(data: CreateLostReportInput, categoryName: string) {
    if (data.title?.trim()) {
      return data.title.trim();
    }

    const brand = data.brand?.trim();
    return [brand, categoryName, 'lost item'].filter(Boolean).join(' ');
  }

  static async createReport(actor: User, data: CreateLostReportInput) {
    if (actor.role !== Role.USER && actor.role !== Role.ADMIN && actor.role !== Role.SUPER_ADMIN) {
      throw new AppError('Unauthorized', 401);
    }

    const campusId = await this.resolveCampusId(actor, data.campusId);

    if (actor.campusId && actor.role === Role.USER && actor.campusId !== campusId) {
      throw new AppError('You can only create lost reports for your assigned campus', 403);
    }

    const campus = await prisma.campus.findUnique({ where: { id: campusId } });

    if (!campus) {
      throw new AppError('Campus not found', 404);
    }

    const [category, location] = await Promise.all([
      this.resolveCategory(campusId, data.categoryId, data.category),
      this.resolveLocation(campusId, data.locationId, data.location),
    ]);

    return prisma.lostReport.create({
      data: {
        title: this.buildTitle(data, category.name),
        description: data.description,
        color: data.color,
        brand: data.brand,
        dateLost: new Date(data.dateLost),
        images: data.images ?? [],
        userId: data.userId,
        campusId,
        categoryId: category.id,
        locationId: location.id,
        status: 'LOST',
      },
      include: {
        category: true,
        location: true,
        campus: true,
      },
    });
  }

  static getUserReports(userId: string) {
    return prisma.lostReport.findMany({
      where: { userId },
      include: {
        category: true,
        location: true,
        campus: true
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  static getReportById(id: string, actor: User) {
    return prisma.lostReport.findFirst({
      where: {
        id,
        ...(actor.role === Role.ADMIN || actor.role === Role.SUPER_ADMIN
          ? actor.role === Role.ADMIN && actor.campusId
            ? { campusId: actor.campusId }
            : {}
          : { userId: actor.id }),
      },
      include: {
        category: true,
        location: true,
        campus: true,
        user: { select: { id: true, name: true, email: true } },
        matchCandidates: {
          include: {
            itemReport: {
              include: {
                campus: true,
                category: true,
                location: true,
              },
            },
          },
          orderBy: { score: 'desc' },
        },
      }
    });
  }
}
