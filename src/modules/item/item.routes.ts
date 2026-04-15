import { Router } from 'express';
import { ItemController } from './item.controller';
import { validate } from '../../middlewares/validate.middleware';
import { protect, restrictTo } from '../../middlewares/auth.middleware';
import { createItemSchema, getItemsQuerySchema, itemIdParamSchema } from './item.validation';

const router = Router();

router.use(protect);

router.get('/', validate(getItemsQuerySchema), ItemController.getItems);
router.get('/:id', validate(itemIdParamSchema), ItemController.getItemById);

// Admin only mutation
router.post(
  '/',
  protect,
  restrictTo('ADMIN', 'SUPER_ADMIN'),
  validate(createItemSchema),
  ItemController.createItem
);

export default router;
