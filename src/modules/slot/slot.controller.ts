import { Response } from 'express';
import asyncHandler from 'express-async-handler';
import { SlotService } from './slot.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { AuthRequest } from '../../middlewares/auth.middleware';
import { requireAuthenticatedUser } from '../../utils/auth';

export class SlotController {
  static createSlot = asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = requireAuthenticatedUser(req);
    const { startTime, endTime, capacity, campusId } = req.body;
    
    const slot = await SlotService.createSlot(user, {
      startTime,
      endTime,
      capacity,
      campusId,
      adminId: user.id
    });
    
    res.status(201).json(ApiResponse.success(slot, 'Pickup slot created successfully'));
  });

  static getAvailableSlots = asyncHandler(async (req: AuthRequest, res: Response) => {
    const campusId = req.query.campusId as string | undefined;
    const slots = await SlotService.getAvailableSlots(requireAuthenticatedUser(req), campusId);
    res.json(ApiResponse.success(slots, 'Available pickup slots retrieved successfully'));
  });

  static cancelSlot = asyncHandler(async (req: AuthRequest, res: Response) => {
    const slot = await SlotService.cancelSlot(requireAuthenticatedUser(req), req.params.id as string);
    res.json(ApiResponse.success(slot, 'Pickup slot cancelled successfully'));
  });
}
