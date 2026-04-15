import { Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';

interface RegisterUserInput {
  email: string;
  password: string;
  name: string;
  campusId?: string;
  role?: Role;
  bootstrapSecret?: string;
}

interface AccessTokenPayload extends jwt.JwtPayload {
  id: string;
  type: 'access';
}

export class AuthService {
  static normalizeEmail(email: string) {
    return email.trim().toLowerCase();
  }

  static signToken(userId: string) {
    const options: jwt.SignOptions = {
      algorithm: 'HS256',
      audience: env.JWT_AUDIENCE,
      expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
      issuer: env.JWT_ISSUER,
      subject: userId,
    };

    return jwt.sign(
      { id: userId, type: 'access' } as AccessTokenPayload,
      env.JWT_SECRET,
      options
    );
  }

  static async hashPassword(password: string) {
    return await bcrypt.hash(password, 12);
  }

  static async comparePassword(candidate: string, hash: string) {
    return await bcrypt.compare(candidate, hash);
  }

  static async registerUser(data: RegisterUserInput) {
    const normalizedEmail = this.normalizeEmail(data.email);

    if (data.campusId) {
      const campus = await prisma.campus.findUnique({ where: { id: data.campusId } });
      if (!campus) {
        throw new AppError('Campus not found', 404);
      }
    }

    const userCount = await prisma.user.count();
    let resolvedRole: Role = 'USER';
    const hasValidBootstrapSecret =
      Boolean(env.ADMIN_BOOTSTRAP_SECRET) && data.bootstrapSecret === env.ADMIN_BOOTSTRAP_SECRET;

    if (data.role && data.role !== 'USER') {
      const canBootstrapPrivilegedRole =
        userCount === 0 && (hasValidBootstrapSecret || env.NODE_ENV !== 'production');

      if (!canBootstrapPrivilegedRole) {
        throw new AppError('Public registration cannot assign privileged roles', 403);
      }

      resolvedRole = data.role;
    }

    const hashedPassword = await this.hashPassword(data.password);
    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        name: data.name.trim(),
        campusId: data.campusId,
        role: resolvedRole,
        password: hashedPassword,
      },
    });
    
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  static async getUserByEmail(email: string) {
    return prisma.user.findUnique({ where: { email: this.normalizeEmail(email) } });
  }

  private static buildNameFromEmail(email: string) {
    const localPart = email.split('@')[0] || 'User';
    return localPart
      .split(/[._-]+/)
      .filter(Boolean)
      .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
      .join(' ') || 'User';
  }

  private static async resolveDefaultCampusId() {
    const existingCampus = await prisma.campus.findFirst({
      orderBy: { createdAt: 'asc' },
    });

    if (existingCampus) {
      return existingCampus.id;
    }

    const createdCampus = await prisma.campus.create({
      data: { name: 'Main Campus' },
    });

    return createdCampus.id;
  }

  static async sendMagicLink(email: string) {
    const normalizedEmail = this.normalizeEmail(email);
    let user = await this.getUserByEmail(normalizedEmail);

    if (!user) {
      user = await prisma.user.create({
        data: {
          email: normalizedEmail,
          name: this.buildNameFromEmail(normalizedEmail),
          role: 'USER',
          campusId: await this.resolveDefaultCampusId(),
          password: await this.hashPassword(crypto.randomBytes(24).toString('hex')),
        },
      });
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...userWithoutPassword } = user;
    return {
      user: userWithoutPassword,
      token: this.signToken(user.id),
    };
  }
}
