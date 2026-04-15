import { Request, Response } from 'express';
import asyncHandler from 'express-async-handler';
import { ItemService } from './item.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { AuthRequest } from '../../middlewares/auth.middleware';
import { requireAuthenticatedUser } from '../../utils/auth';
import { EventPublisher } from '../../services/api/events/event.publisher';

export class ItemController {
  static createItem = asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = requireAuthenticatedUser(req);
    const itemData = {
      ...req.body,
      reporterId: user.id,
    };

    const item = await ItemService.createItem(user, itemData);
    await ItemService.invalidateItemsCache();
    await EventPublisher.publishItemReported(item.id);
    res.status(201).json(ApiResponse.success(item, 'Item reported successfully'));
  });

  static getItems = asyncHandler(async (req: AuthRequest, res: Response) => {
    const items = await ItemService.getItems(req.query, requireAuthenticatedUser(req));
    res.json(ApiResponse.success(items, 'Items fetched successfully'));
  });

  static getItemById = asyncHandler(async (req: AuthRequest, res: Response) => {
    const id = req.params.id as string;
    const item = await ItemService.getItemById(id, requireAuthenticatedUser(req));
    if (!item) {
      res.status(404).json(ApiResponse.error('Item not found'));
      return;
    }
    res.json(ApiResponse.success(item, 'Item fetched successfully'));
  });
}
