import { Request, Response, NextFunction } from "express";
import { logger } from "../../../infrastructure/logging/privacyLogger.js";

export function requestLogger(req: Request, _res: Response, next: NextFunction): void {
  // Never log body containing patient names, phone numbers, or clinical measurements
  logger.info(`${req.method} ${req.path}`, {
    method: req.method,
    path: req.path,
    query: req.query,
    ip: req.ip,
  });
  next();
}
