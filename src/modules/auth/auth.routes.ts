import { Router } from 'express';
import { AuthController } from './auth.controller';
import { validate } from '../../middlewares/validate.middleware';
import { protect } from '../../middlewares/auth.middleware';
import { z } from 'zod';

const router = Router();

const registerSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(8),
    name: z.string().min(2),
    role: z.enum(['USER', 'ADMIN', 'SUPER_ADMIN']).optional(),
    campusId: z.string().length(24).optional(),
    bootstrapSecret: z.string().min(8).optional(),
  })
});

const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(8),
  })
});

const magicLinkSchema = z.object({
  body: z.object({
    email: z.string().email(),
  }),
});

router.post('/register', validate(registerSchema), AuthController.register);
router.post('/login', validate(loginSchema), AuthController.login);
router.post('/send-magic-link', validate(magicLinkSchema), AuthController.sendMagicLink);

// Protected routes
router.get('/me', protect, AuthController.me);

export default router;
