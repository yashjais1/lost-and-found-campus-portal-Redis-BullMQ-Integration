import { Router } from 'express';
import { ClaimController } from './claim.controller';
import { validate } from '../../middlewares/validate.middleware';
import { protect, restrictTo } from '../../middlewares/auth.middleware';
import {
  assignSlotSchema,
  claimIdParamSchema,
  createClaimSchema,
  getClaimsQuerySchema,
  updateClaimStatusSchema,
} from './claim.validation';

const router = Router();

router.use(protect);

router.get('/', validate(getClaimsQuerySchema), ClaimController.getClaims);
router.post('/', validate(createClaimSchema), ClaimController.createClaim);
router.get('/:id', validate(claimIdParamSchema), ClaimController.getClaimById);

// Admin / Super Admin logic explicitly isolating patching constraints
router.patch(
  '/:id/approve',
  restrictTo('ADMIN', 'SUPER_ADMIN'),
  validate(claimIdParamSchema),
  validate(updateClaimStatusSchema),
  ClaimController.approveClaim
);
router.patch(
  '/:id/reject',
  restrictTo('ADMIN', 'SUPER_ADMIN'),
  validate(claimIdParamSchema),
  validate(updateClaimStatusSchema),
  ClaimController.rejectClaim
);
router.patch(
  '/:id/assign-slot',
  restrictTo('ADMIN', 'SUPER_ADMIN'),
  validate(claimIdParamSchema),
  validate(assignSlotSchema),
  ClaimController.assignSlot
);
router.patch(
  '/:id/select-slot',
  restrictTo('ADMIN', 'SUPER_ADMIN'),
  validate(claimIdParamSchema),
  validate(assignSlotSchema),
  ClaimController.selectSlot
);

export default router;
