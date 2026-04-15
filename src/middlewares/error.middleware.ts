import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import jwt from 'jsonwebtoken';
import { ApiResponse } from '../utils/ApiResponse';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';
import { logger } from '../config/logger';

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  let statusCode = 500;
  let message = 'Internal Server Error';
  let errors: unknown;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    message = 'Validation failed';
    errors = err.issues;
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      statusCode = 409;
      message = 'A unique constraint was violated';
    } else if (err.code === 'P2025') {
      statusCode = 404;
      message = 'Requested resource was not found';
    } else {
      message = 'Database request failed';
    }
  } else if (err instanceof Prisma.PrismaClientValidationError) {
    statusCode = 400;
    message = 'Database validation failed';
  } else if (err instanceof jwt.TokenExpiredError) {
    statusCode = 401;
    message = 'Authentication token expired';
  } else if (err instanceof jwt.JsonWebTokenError) {
    statusCode = 401;
    message = 'Invalid authentication token';
  } else if (err instanceof Error) {
    message = err.message || message;
  }

  logger.error('Request failed', {
    method: req.method,
    path: req.originalUrl,
    statusCode,
    message,
    stack: err instanceof Error ? err.stack : undefined,
  });

  res.status(statusCode).json(
    ApiResponse.error(
      message,
      env.NODE_ENV === 'development'
        ? errors ?? (err instanceof Error ? err.stack : undefined)
        : errors
    )
  );
};
