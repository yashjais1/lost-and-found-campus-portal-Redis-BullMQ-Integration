import { Router } from 'express';
import { MetaController } from './meta.controller';

const router = Router();

// Public routes — no authentication required
router.get('/categories', MetaController.getCategories);
router.get('/locations', MetaController.getLocations);

export default router;
