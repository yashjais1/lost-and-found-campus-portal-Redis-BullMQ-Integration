import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ApiResponse } from '../utils/ApiResponse';

export const validate = (schema: ZodSchema<any>) => 
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });

      req.body = parsed.body ?? req.body;
      req.params = parsed.params ?? req.params;

      if (parsed.query && typeof req.query === 'object' && req.query !== null) {
        Object.assign(req.query as Record<string, unknown>, parsed.query);
      }

      return next();
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json(
          ApiResponse.error('Validation failed', error.issues)
        );
      }
      return next(error);
    }
  };
