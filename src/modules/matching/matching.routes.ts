import { Router } from 'express';
import { MatchingController } from './matching.controller';
import { protect } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { getMatchesSchema } from './matching.validation';

const router = Router();

// Protect matching triggers via user identities
router.use(protect);

router.get('/:lostReportId', validate(getMatchesSchema), MatchingController.getMatches);

export default router;
