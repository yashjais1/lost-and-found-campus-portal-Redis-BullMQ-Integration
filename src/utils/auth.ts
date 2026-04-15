import { User } from '@prisma/client';
import { AuthRequest } from '../middlewares/auth.middleware';
import { AppError } from './AppError';

export const requireAuthenticatedUser = (req: AuthRequest): User => {
  if (!req.user) {
    throw new AppError('Unauthorized', 401);
  }

  return req.user;
};
