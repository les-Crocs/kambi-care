import { Request, Response, NextFunction } from "express";
import { Role } from "../../../domain/types.js";
import { ForbiddenError, UnauthorizedError } from "../../../domain/errors.js";

export function requireRole(...allowedRoles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new UnauthorizedError("Authentication required"));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ForbiddenError(
          `Access denied: role ${req.user.role} does not have required permissions (${allowedRoles.join(
            ", "
          )})`
        )
      );
    }

    next();
  };
}
