import { Router } from 'express';
import { LostReportController } from './lost-report.controller';
import { validate } from '../../middlewares/validate.middleware';
import { protect } from '../../middlewares/auth.middleware';
import { createLostReportSchema, lostReportIdParamSchema } from './lost-report.validation';

const router = Router();

// All routes require authentication because they belong to the specific user reporting the loss
router.use(protect);

router.post('/', validate(createLostReportSchema), LostReportController.createReport);
router.get('/', LostReportController.getUserReports);
router.get('/:id', validate(lostReportIdParamSchema), LostReportController.getReportById);

export default router;
