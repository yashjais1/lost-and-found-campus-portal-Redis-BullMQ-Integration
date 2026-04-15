import { Router } from 'express';
import { NotificationController } from './notification.controller';
import { protect } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { notificationIdParamSchema } from './notification.validation';

const router = Router();

router.use(protect);
router.get('/', NotificationController.getUserNotifications);
router.patch('/:id/read', validate(notificationIdParamSchema), NotificationController.markAsRead);

export default router;
