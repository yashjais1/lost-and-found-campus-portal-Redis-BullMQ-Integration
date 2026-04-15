import dotenv from 'dotenv';
import { z } from 'zod';
import { logger } from './logger';

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('3000'),
  DATABASE_URL: z.string(),
  REDIS_URL: z.string(),
  CACHE_TTL_SECONDS: z.coerce.number().int().positive().default(60),
  JWT_SECRET: z.string(),
  JWT_EXPIRES_IN: z.string().default('12h'),
  JWT_ISSUER: z.string().default('lost-and-found-campus-portal'),
  JWT_AUDIENCE: z.string().default('lost-and-found-campus-portal-users'),
  ADMIN_BOOTSTRAP_SECRET: z.string().optional(),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  logger.error('Invalid environment variables', {
    errors: parsedEnv.error.format(),
  });
  process.exit(1);
}

export const env = parsedEnv.data;
