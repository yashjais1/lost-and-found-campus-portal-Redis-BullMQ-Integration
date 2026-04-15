import { Router } from 'express';
import { SlotController } from './slot.controller';
import { validate } from '../../middlewares/validate.middleware';
import { protect, restrictTo } from '../../middlewares/auth.middleware';
import { createSlotSchema, getSlotsQuerySchema, slotIdParamSchema } from './slot.validation';

const router = Router();

router.use(protect);

router.get('/', validate(getSlotsQuerySchema), SlotController.getAvailableSlots);

// Admin / Super Admin logic protecting slot generation natively
router.post('/', restrictTo('ADMIN', 'SUPER_ADMIN'), validate(createSlotSchema), SlotController.createSlot);
router.patch(
  '/:id/cancel',
  restrictTo('ADMIN', 'SUPER_ADMIN'),
  validate(slotIdParamSchema),
  SlotController.cancelSlot
);

export default router;
