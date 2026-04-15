import { Response } from 'express';
import asyncHandler from 'express-async-handler';
import { ClaimService } from './claim.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { AuthRequest } from '../../middlewares/auth.middleware';
import { requireAuthenticatedUser } from '../../utils/auth';
import { EventPublisher } from '../../services/api/events/event.publisher';
import { ItemService } from '../item/item.service';
import { MatchingService } from '../matching/matching.service';

export class ClaimController {
  static createClaim = asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = requireAuthenticatedUser(req);
    const { lostReportId, matchCandidateId, verificationAnswer } = req.body;
    
    const claim = await ClaimService.createClaim(user, lostReportId, matchCandidateId, verificationAnswer);
    await MatchingService.invalidateStoredMatchesCache(claim.lostReportId);
    await EventPublisher.publishClaimCreated(claim.id);
    res.status(201).json(ApiResponse.success(claim, 'Claim request submitted successfully'));
  });

  static getClaims = asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = requireAuthenticatedUser(req);
    const claims = await ClaimService.getClaims(user, req.query.status as any);
    res.json(ApiResponse.success(claims, 'Claims retrieved successfully'));
  });

  static getClaimById = asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = requireAuthenticatedUser(req);
    const claim = await ClaimService.getClaimById(user, req.params.id as string);
    if (!claim) {
      res.status(404).json(ApiResponse.error('Claim not found'));
      return;
    }

    res.json(ApiResponse.success(claim, 'Claim retrieved successfully'));
  });

  static approveClaim = asyncHandler(async (req: AuthRequest, res: Response) => {
    const claim = await ClaimService.updateClaimStatus(
      requireAuthenticatedUser(req),
      req.params.id as string,
      'APPROVED',
      req.body?.reviewNotes
    );
    await ItemService.invalidateItemsCache();
    await MatchingService.invalidateStoredMatchesCache(claim.lostReportId);
    await EventPublisher.publishClaimApproved(claim.id);
    res.json(ApiResponse.success(claim, 'Claim approved successfully'));
  });

  static rejectClaim = asyncHandler(async (req: AuthRequest, res: Response) => {
    const claim = await ClaimService.updateClaimStatus(
      requireAuthenticatedUser(req),
      req.params.id as string,
      'REJECTED',
      req.body?.reviewNotes
    );
    await MatchingService.invalidateStoredMatchesCache(claim.lostReportId);
    res.json(ApiResponse.success(claim, 'Claim rejected successfully'));
  });

  static selectSlot = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { pickupSlotId } = req.body;
    const claim = await ClaimService.selectSlot(req.params.id as string, requireAuthenticatedUser(req), pickupSlotId);

    res.json(ApiResponse.success(claim, 'Pickup slot assigned successfully'));
  });

  static assignSlot = asyncHandler(async (req: AuthRequest, res: Response) => {
    const { pickupSlotId } = req.body;
    const claim = await ClaimService.assignSlot(req.params.id as string, requireAuthenticatedUser(req), pickupSlotId);

    res.json(ApiResponse.success(claim, 'Pickup slot assigned successfully'));
  });
}
