import { Response } from 'express';
import asyncHandler from 'express-async-handler';
import { MatchingService } from './matching.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { AuthRequest } from '../../middlewares/auth.middleware';
import { requireAuthenticatedUser } from '../../utils/auth';

export class MatchingController {
  static getMatches = asyncHandler(async (req: AuthRequest, res: Response) => {
    const lostReportId = req.params.lostReportId as string;
    
    const matches = await MatchingService.getStoredMatches(requireAuthenticatedUser(req), lostReportId);
    res.json(ApiResponse.success(matches, 'Matches retrieved successfully'));
  });
}
