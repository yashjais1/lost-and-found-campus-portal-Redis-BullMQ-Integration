import { z } from 'zod';

export const createHandoverSchema = z.object({
  body: z.object({
    claimId: z.string().length(24),
    notes: z.string().max(1000).optional(),
    signatureUrl: z.string().url().optional(),
  })
});
