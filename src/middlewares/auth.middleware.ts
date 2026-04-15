import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Role, User } from '@prisma/client';
import asyncHandler from 'express-async-handler';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { ApiResponse } from '../utils/ApiResponse';

export interface AuthRequest extends Request {
  user?: User;
}

interface VerifiedAccessToken extends jwt.JwtPayload {
  id: string;
  sub: string;
  type: 'access';
}

export const protect = asyncHandler(async (req: AuthRequest, res: Response, next: NextFunction) => {
  let token: string | undefined;
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    token = authHeader.slice('Bearer '.length).trim();
  }

  if (!token) {
    res.status(401).json(ApiResponse.error('You are not logged in!'));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
      audience: env.JWT_AUDIENCE,
      issuer: env.JWT_ISSUER,
    }) as VerifiedAccessToken;

    if (decoded.type !== 'access' || !decoded.sub || decoded.sub !== decoded.id) {
      res.status(401).json(ApiResponse.error('Invalid token.'));
      return;
    }

    const currentUser = await prisma.user.findUnique({ where: { id: decoded.id } });

    if (!currentUser) {
      res.status(401).json(ApiResponse.error('The user belonging to this token no longer exists.'));
      return;
    }

    req.user = currentUser;
    next();
  } catch (err) {
    res.status(401).json(ApiResponse.error('Invalid token.'));
    return;
  }
});

export const restrictTo = (...roles: Role[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json(ApiResponse.error('You do not have permission to perform this action'));
      return;
    }
    next();
  };
};
