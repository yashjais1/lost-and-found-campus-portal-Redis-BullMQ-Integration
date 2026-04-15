import { ClaimStatus } from '@prisma/client';
import { z } from 'zod';

export const createClaimSchema = z.object({
  body: z.object({
    lostReportId: z.string().length(24),
    matchCandidateId: z.string().length(24),
    verificationAnswer: z.string().min(5),
  })
});

export const assignSlotSchema = z.object({
  body: z.object({
    pickupSlotId: z.string().length(24),
  })
});

export const claimIdParamSchema = z.object({
  params: z.object({
    id: z.string().length(24),
  }),
});

export const updateClaimStatusSchema = z.object({
  body: z.object({
    reviewNotes: z.string().min(3).max(500).optional(),
  }).optional(),
});

export const getClaimsQuerySchema = z.object({
  query: z.object({
    status: z.nativeEnum(ClaimStatus).optional(),
  }).optional(),
});
