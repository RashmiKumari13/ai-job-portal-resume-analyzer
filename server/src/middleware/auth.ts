import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UserRole } from '@careerpilot/shared';
import { env } from '../config/env';
import { User, IUser } from '../models/User';
import { AppError } from './errorHandler';

export interface AuthTokenPayload {
  userId: string;
  role: UserRole;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: IUser;
      auth?: AuthTokenPayload;
    }
  }
}

export function signToken(user: IUser): string {
  const payload: AuthTokenPayload = {
    userId: user._id.toString(),
    role: user.role,
    email: user.email,
  };
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

function extractToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) {
      throw new AppError('Authentication required. Please log in.', 401);
    }

    let decoded: AuthTokenPayload;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload;
    } catch {
      throw new AppError('Invalid or expired session token.', 401);
    }

    const user = await User.findById(decoded.userId).select('-passwordHash');
    if (!user) {
      throw new AppError('Account no longer exists.', 401);
    }
    if (!user.isActive) {
      throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
    }

    req.user = user;
    req.auth = {
      userId: user._id.toString(),
      role: user.role,
      email: user.email,
    };
    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) return next();

    const decoded = jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload;
    const user = await User.findById(decoded.userId).select('-passwordHash');
    if (user && user.isActive) {
      req.user = user;
      req.auth = {
        userId: user._id.toString(),
        role: user.role,
        email: user.email,
      };
    }
  } catch {
    // Ignore invalid optional token
  }
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user || !req.auth) {
      next(new AppError('Authentication required.', 401));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(
        new AppError(
          `Access denied. This action requires role: ${roles.join(' or ')}.`,
          403,
        ),
      );
      return;
    }
    next();
  };
}
