import { Response } from 'express';
import asyncHandler from 'express-async-handler';
import { UserService } from './user.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { AuthRequest } from '../../middlewares/auth.middleware';
import { requireAuthenticatedUser } from '../../utils/auth';

export class UserController {
  static getUsers = asyncHandler(async (req: AuthRequest, res: Response) => {
    const users = await UserService.getAllUsers(requireAuthenticatedUser(req));
    res.json(ApiResponse.success(users));
  });

  static getUserById = asyncHandler(async (req: AuthRequest, res: Response) => {
    const id = req.params.id as string;
    const user = await UserService.getUserById(requireAuthenticatedUser(req), id);
    
    if (!user) {
      res.status(404).json(ApiResponse.error('User not found'));
      return;
    }
    
    res.json(ApiResponse.success(user));
  });

  static updateUserRole = asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await UserService.updateUserRole({
      userId: req.params.id as string,
      role: req.body.role,
      campusId: req.body.campusId,
    });

    res.json(ApiResponse.success(user, 'User role updated successfully'));
  });
}
