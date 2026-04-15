import { Response } from 'express';
import asyncHandler from 'express-async-handler';
import { NotificationService } from './notification.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { AuthRequest } from '../../middlewares/auth.middleware';
import { requireAuthenticatedUser } from '../../utils/auth';

export class NotificationController {
  static getUserNotifications = asyncHandler(async (req: AuthRequest, res: Response) => {
    const notifications = await NotificationService.getUserNotifications(requireAuthenticatedUser(req).id);
    res.json(ApiResponse.success(notifications, 'Notifications fetched successfully'));
  });

  static markAsRead = asyncHandler(async (req: AuthRequest, res: Response) => {
    const notification = await NotificationService.markAsRead(req.params.id as string, requireAuthenticatedUser(req).id);
    res.json(ApiResponse.success(notification, 'Notification marked as read'));
  });
}
