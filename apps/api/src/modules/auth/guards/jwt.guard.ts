import { Request, Response, NextFunction } from "express";
import { verifyToken, type TokenPayload } from "../../../shared/crypto.js";
import { UnauthorizedError, ForbiddenError } from "../../../domain/errors/app-errors.js";
import { asyncHandler } from "../../../shared/middleware.js";

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

export const requireAuth = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    throw new UnauthorizedError("Missing access token");
  }
  const token = header.slice(7).trim();
  try {
    req.user = verifyToken(token);
  } catch {
    throw new UnauthorizedError("Invalid access token");
  }
  next();
});

export function requireRole(...allowedRoles: string[]) {
  return asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    if (!allowedRoles.includes(req.user.role)) {
      throw new ForbiddenError("Insufficient permissions");
    }
    next();
  });
}
