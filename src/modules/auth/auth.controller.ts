import { Request, Response } from 'express';
import asyncHandler from 'express-async-handler';
import { AuthService } from './auth.service';
import { ApiResponse } from '../../utils/ApiResponse';
import { AuthRequest } from '../../middlewares/auth.middleware';

export class AuthController {
  private static setAuthResponseHeaders(res: Response) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');
  }
  
  static register = asyncHandler(async (req: Request, res: Response) => {
    const { email, password, name, role, campusId, bootstrapSecret } = req.body;
    
    // Check if user exists
    const existing = await AuthService.getUserByEmail(email);
    if (existing) {
      res.status(400).json(ApiResponse.error('Email already in use'));
      return;
    }

    const user = await AuthService.registerUser({ email, password, name, role, campusId, bootstrapSecret });
    const token = AuthService.signToken(user.id);
    this.setAuthResponseHeaders(res);

    res.status(201).json(ApiResponse.success({ user, token }, 'User successfully registered'));
  });

  static login = asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body;

    const user = await AuthService.getUserByEmail(email);
    
    if (!user || !(await AuthService.comparePassword(password, user.password))) {
      res.status(401).json(ApiResponse.error('Incorrect email or password'));
      return;
    }

    const token = AuthService.signToken(user.id);
    this.setAuthResponseHeaders(res);
    
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password: _, ...userWithoutPassword } = user;

    res.json(ApiResponse.success({ user: userWithoutPassword, token }, 'Successfully logged in'));
  });

  static sendMagicLink = asyncHandler(async (req: Request, res: Response) => {
    const { email } = req.body;
    const session = await AuthService.sendMagicLink(email);

    this.setAuthResponseHeaders(res);
    res.json(ApiResponse.success(session, 'Magic link sent successfully'));
  });

  static me = asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json(ApiResponse.error('Unauthorized'));
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password: _, ...userWithoutPassword } = req.user;
    this.setAuthResponseHeaders(res);
    res.json(ApiResponse.success(userWithoutPassword, 'Current user data fetched'));
  });
}
