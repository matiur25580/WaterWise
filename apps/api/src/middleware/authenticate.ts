import type { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../services/auth-tokens.js";
import { ApiError } from "../utils/api-error.js";

declare global {
  namespace Express { interface Request { actor?: { userId: string }; } }
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.get("authorization");
  if (!header?.startsWith("Bearer ")) return next(new ApiError(401, "UNAUTHENTICATED", "Authentication required"));
  try {
    const claims = verifyAccessToken(header.slice(7));
    req.actor = { userId: claims.sub };
    next();
  } catch {
    next(new ApiError(401, "INVALID_TOKEN", "Access token is invalid or expired"));
  }
}
