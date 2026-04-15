import { Response } from 'express';
import asyncHandler from 'express-async-handler';
import { LostReportService } from './lost-report.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { AuthRequest } from '../../middlewares/auth.middleware';
import { requireAuthenticatedUser } from '../../utils/auth';
import { EventPublisher } from '../../services/api/events/event.publisher';

export class LostReportController {
  static createReport = asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = requireAuthenticatedUser(req);
    const data = {
      ...req.body,
      userId: user.id
    };

    const report = await LostReportService.createReport(user, data);
    await EventPublisher.publishLostReportCreated(report.id);
    res.status(201).json(ApiResponse.success(report, 'Lost report created successfully'));
  });

  static getUserReports = asyncHandler(async (req: AuthRequest, res: Response) => {
    const reports = await LostReportService.getUserReports(requireAuthenticatedUser(req).id);
    res.json(ApiResponse.success(reports, 'Your lost reports fetched successfully'));
  });

  static getReportById = asyncHandler(async (req: AuthRequest, res: Response) => {
    const id = req.params.id as string;
    const report = await LostReportService.getReportById(id, requireAuthenticatedUser(req));
    if (!report) {
      res.status(404).json(ApiResponse.error('Lost report not found or unauthorized'));
      return;
    }
    res.json(ApiResponse.success(report, 'Lost report fetched successfully'));
  });
}
