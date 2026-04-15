import { Router } from 'express';
import { UserController } from './user.controller';
import { protect, restrictTo } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { updateUserRoleSchema } from './user.validation';

const router = Router();

router.use(protect);

router.get('/', restrictTo('ADMIN', 'SUPER_ADMIN'), UserController.getUsers);
router.get('/:id', UserController.getUserById);
router.patch(
  '/:id/role',
  restrictTo('SUPER_ADMIN'),
  validate(updateUserRoleSchema),
  UserController.updateUserRole
);

export default router;
