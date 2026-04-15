import { z } from 'zod';
import { ItemStatus } from '@prisma/client';
import { ITEM_CATEGORIES } from '../../constants/categories';

export const createItemSchema = z.object({
  body: z.object({
    title: z.string().min(2).optional(),
    description: z.string().min(5),
    color: z.string().optional(),
    brand: z.string().optional(),
    dateFound: z.string().datetime().or(z.date().transform(d => d.toISOString())),
    images: z.array(z.string().url()).default([]),
    campusId: z.string().length(24).optional(),
    // Accept either predefined enum name or DB ObjectId
    categoryId: z.string().length(24).optional(),
    category: z.enum(ITEM_CATEGORIES as unknown as [string, ...string[]]).optional(),
    locationId: z.string().length(24).optional(),
    location: z.string().min(2).optional(),
  })
    .refine((body) => Boolean(body.categoryId || body.category), {
      message: `Category is required. Must be one of: ${ITEM_CATEGORIES.join(', ')}`,
      path: ['category'],
    })
    .refine((body) => Boolean(body.locationId || body.location), {
      message: 'Location is required. Please select a valid VIT campus location.',
      path: ['location'],
    }),
});

export const getItemsQuerySchema = z.object({
  query: z.object({
    campusId: z.string().length(24).optional(),
    categoryId: z.string().length(24).optional(),
    locationId: z.string().length(24).optional(),
    status: z.nativeEnum(ItemStatus).optional(),
    search: z.string().optional(),
  }).optional(),
});

export const itemIdParamSchema = z.object({
  params: z.object({
    id: z.string().length(24),
  }),
});
