import { Router } from 'express';
import { HandoverController } from './handover.controller';
import { validate } from '../../middlewares/validate.middleware';
import { protect, restrictTo } from '../../middlewares/auth.middleware';
import { createHandoverSchema } from './handover.validation';

const router = Router();

// Fully lock ALL operations verifying identity exclusively to global administrative arrays
router.use(protect);
router.use(restrictTo('ADMIN', 'SUPER_ADMIN'));

router.post('/', validate(createHandoverSchema), HandoverController.createHandover);

export default router;
