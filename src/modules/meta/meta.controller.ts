import { Request, Response } from 'express';
import asyncHandler from 'express-async-handler';
import { prisma } from '../../config/prisma';
import { ApiResponse } from '../../utils/ApiResponse';

export class MetaController {
  /**
   * GET /api/v1/meta/categories
   * Returns all categories seeded in the database (id + name).
   * Public route — no auth required.
   */
  static getCategories = asyncHandler(async (req: Request, res: Response) => {
    const campusName = (req.query.campus as string) || 'Main Campus';

    const campus = await prisma.campus.findFirst({ where: { name: campusName } });
    if (!campus) {
      res.json(ApiResponse.success([], 'No campus found'));
      return;
    }

    const categories = await prisma.category.findMany({
      where: { campusId: campus.id },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });

    res.json(ApiResponse.success(categories, 'Categories fetched'));
  });

  /**
   * GET /api/v1/meta/locations
   * Returns all VIT locations seeded in the database (id + name).
   * Public route — no auth required.
   */
  static getLocations = asyncHandler(async (req: Request, res: Response) => {
    const campusName = (req.query.campus as string) || 'Main Campus';

    const campus = await prisma.campus.findFirst({ where: { name: campusName } });
    if (!campus) {
      res.json(ApiResponse.success([], 'No campus found'));
      return;
    }

    const locations = await prisma.location.findMany({
      where: { campusId: campus.id },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });

    res.json(ApiResponse.success(locations, 'Locations fetched'));
  });
}
