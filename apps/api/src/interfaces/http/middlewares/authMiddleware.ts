import { Request, Response, NextFunction } from "express";
import { ITokenService, TokenPayload } from "../../../application/ports/authService.js";
import { UnauthorizedError } from "../../../domain/errors.js";

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

export function createAuthMiddleware(tokenService: ITokenService) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return next(new UnauthorizedError("Missing or invalid Authorization header"));
    }

    const token = authHeader.substring(7).trim();
    try {
      const payload = tokenService.verifyToken(token);
      req.user = payload;
      next();
    } catch (err) {
      next(err);
    }
  };
}
