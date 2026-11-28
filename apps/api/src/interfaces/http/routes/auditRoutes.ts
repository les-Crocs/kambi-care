import { Router } from "express";
import { IAuditLogRepository } from "../../../application/ports/auditLogRepository.js";
import { createAuthMiddleware } from "../middlewares/authMiddleware.js";
import { requireRole } from "../middlewares/requireRole.js";
import { ITokenService } from "../../../application/ports/authService.js";
import { Role } from "../../../domain/types.js";

export function createAuditRouter(
  auditRepo: IAuditLogRepository,
  tokenService: ITokenService
): Router {
  const router = Router();
  const auth = createAuthMiddleware(tokenService);

  // GET /audit-logs (Camp Coordinator, Supervisor)
  router.get(
    "/audit-logs",
    auth,
    requireRole(Role.CAMP_COORDINATOR, Role.SUPERVISOR),
    async (req, res, next) => {
      try {
        const { actorId, entityType, entityId, limit } = req.query;
        const logs = await auditRepo.list({
          actorId: actorId ? String(actorId) : undefined,
          entityType: entityType ? String(entityType) : undefined,
          entityId: entityId ? String(entityId) : undefined,
          limit: limit ? Number(limit) : undefined,
        });
        res.status(200).json(logs);
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
