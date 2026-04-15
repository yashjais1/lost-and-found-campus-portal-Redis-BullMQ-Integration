import { Response } from 'express';
import asyncHandler from 'express-async-handler';
import { HandoverService } from './handover.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { AuthRequest } from '../../middlewares/auth.middleware';
import { requireAuthenticatedUser } from '../../utils/auth';
import { ItemService } from '../item/item.service';
import { MatchingService } from '../matching/matching.service';

export class HandoverController {
  static createHandover = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { claimId, notes, signatureUrl } = req.body;
    
    const handover = await HandoverService.processHandover(requireAuthenticatedUser(req), claimId, { notes, signatureUrl });
    await ItemService.invalidateItemsCache();
    await MatchingService.invalidateStoredMatchesCache(handover.claimRequest.lostReportId);
    
    res.status(201).json(ApiResponse.success(handover, 'Item handed over successfully.'));
  });
}
