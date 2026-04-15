import { z } from 'zod';

export const createSlotSchema = z.object({
  body: z.object({
    startTime: z.string().datetime().or(z.date().transform(d => d.toISOString())),
    endTime: z.string().datetime().or(z.date().transform(d => d.toISOString())),
    capacity: z.number().int().min(1),
    campusId: z.string().length(24).optional(),
  })
});

export const getSlotsQuerySchema = z.object({
  query: z.object({
    campusId: z.string().length(24).optional(),
  }).optional()
});

export const slotIdParamSchema = z.object({
  params: z.object({
    id: z.string().length(24),
  }),
});
