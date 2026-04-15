import { z } from 'zod';

export const getMatchesSchema = z.object({
  params: z.object({
    lostReportId: z.string().length(24),
  }),
});
