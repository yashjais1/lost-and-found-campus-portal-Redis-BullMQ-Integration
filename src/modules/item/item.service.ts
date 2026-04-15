import { Prisma, ItemStatus, Role, User } from '@prisma/client';
import { logger } from '../../config/logger';
import { prisma } from '../../config/prisma';
import { CacheService } from '../../services/cache/cache.service';
import { buildItemsCacheKey, getItemsCachePattern } from '../../services/cache/cache.keys';
import { AppError } from '../../utils/AppError';

type CreateItemInput = {
  title?: string;
  description: string;
  color?: string;
  brand?: string;
  dateFound: string | Date;
  images?: string[];
  campusId?: string;
  categoryId?: string;
  category?: string;
  locationId?: string;
  location?: string;
  reporterId: string;
};

interface FilterItemsDTO {
  campusId?: string;
  categoryId?: string;
  locationId?: string;
  status?: ItemStatus;
  search?: string;
}

export class ItemService {
  static async invalidateItemsCache() {
    await CacheService.delByPattern(getItemsCachePattern());
  }

  private static assertCampusAccess(actor: User, campusId: string) {
    if (actor.role === Role.SUPER_ADMIN) {
      return;
    }

    if (actor.role !== Role.ADMIN) {
      throw new AppError('Only admins can manage item reports', 403);
    }

    if (!actor.campusId || actor.campusId !== campusId) {
      throw new AppError('You can only manage item reports for your assigned campus', 403);
    }
  }

  private static async resolveCampusId(actor: User, campusId?: string) {
    if (campusId) {
      this.assertCampusAccess(actor, campusId);
      return campusId;
    }

    if (actor.campusId) {
      this.assertCampusAccess(actor, actor.campusId);
      return actor.campusId;
    }

    if (actor.role !== Role.SUPER_ADMIN) {
      throw new AppError('You do not have permission to manage item reports', 403);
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

  private static buildTitle(data: CreateItemInput, categoryName: string) {
    if (data.title?.trim()) {
      return data.title.trim();
    }

    const brand = data.brand?.trim();
    return [brand, categoryName, 'found item'].filter(Boolean).join(' ');
  }

  static async createItem(actor: User, data: CreateItemInput) {
    const campusId = await this.resolveCampusId(actor, data.campusId);

    const campus = await prisma.campus.findUnique({ where: { id: campusId } });

    if (!campus) {
      throw new AppError('Campus not found', 404);
    }

    const [category, location] = await Promise.all([
      this.resolveCategory(campusId, data.categoryId, data.category),
      this.resolveLocation(campusId, data.locationId, data.location),
    ]);

    return prisma.itemReport.create({
      data: {
        title: this.buildTitle(data, category.name),
        description: data.description,
        color: data.color,
        brand: data.brand,
        dateFound: new Date(data.dateFound),
        images: data.images ?? [],
        campusId,
        categoryId: category.id,
        locationId: location.id,
        reporterId: data.reporterId,
        status: 'AVAILABLE',
      },
      include: {
        category: true,
        location: true,
        campus: true,
        reporter: { select: { id: true, name: true, email: true } },
      },
    });
  }

  static async getItems(filters: FilterItemsDTO, actor: User) {
    const cacheKey = buildItemsCacheKey(actor, {
      campusId: filters.campusId,
      categoryId: filters.categoryId,
      locationId: filters.locationId,
      status: filters.status,
      search: filters.search,
    });

    const cachedItems = await CacheService.get<Awaited<ReturnType<typeof prisma.itemReport.findMany>>>(cacheKey);
    if (cachedItems) {
      logger.info('Fetched from Cache', {
        path: '/api/v1/items',
        cacheKey,
      });
      return cachedItems;
    }

    const where: Prisma.ItemReportWhereInput = {};

    if (actor.role !== Role.SUPER_ADMIN && actor.campusId) {
      where.campusId = actor.campusId;
    } else if (filters.campusId) {
      where.campusId = filters.campusId;
    }

    if (filters.categoryId) where.categoryId = filters.categoryId;
    if (filters.locationId) where.locationId = filters.locationId;
    if (filters.status) where.status = filters.status;
    if (filters.search) {
      where.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
        { brand: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const items = await prisma.itemReport.findMany({
      where,
      include: {
        campus: true,
        category: true,
        location: true,
        reporter: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    logger.info('Fetched from DB', {
      path: '/api/v1/items',
      cacheKey,
    });
    await CacheService.set(cacheKey, items);
    return items;
  }

  static async getItemById(id: string, actor: User) {
    const item = await prisma.itemReport.findUnique({
      where: { id },
      include: {
        category: true,
        location: true,
        campus: true,
        reporter: { select: { id: true, name: true, email: true } },
      },
    });

    if (!item) {
      return null;
    }

    if (actor.role !== Role.SUPER_ADMIN && actor.campusId && item.campusId !== actor.campusId) {
      throw new AppError('You do not have access to this item report', 403);
    }

    return item;
  }
}
