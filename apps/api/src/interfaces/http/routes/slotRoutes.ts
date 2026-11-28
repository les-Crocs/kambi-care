import { Router } from "express";
import { SlotApplicationService } from "../../../application/services/slotApplicationService.js";
import { createAuthMiddleware } from "../middlewares/authMiddleware.js";
import { requireRole } from "../middlewares/requireRole.js";
import { ITokenService } from "../../../application/ports/authService.js";
import { Role } from "../../../domain/types.js";

export function createSlotRouter(
  slotService: SlotApplicationService,
  tokenService: ITokenService
): Router {
  const router = Router();
  const auth = createAuthMiddleware(tokenService);

  // GET /slots?from=&to=&serviceLine=
  router.get("/slots", auth, async (req, res, next) => {
    try {
      const { from, to, serviceLine } = req.query;
      const slots = await slotService.listAvailable({
        from: from ? new Date(String(from)) : undefined,
        to: to ? new Date(String(to)) : undefined,
        serviceLine: serviceLine ? String(serviceLine) : undefined,
      });
      res.status(200).json(slots);
    } catch (err) {
      next(err);
    }
  });

  // POST /slots
  router.post(
    "/slots",
    auth,
    requireRole(Role.CAMP_COORDINATOR, Role.SUPERVISOR),
    async (req, res, next) => {
      try {
        const slot = await slotService.createSlot(req.body);
        res.status(201).json(slot);
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
