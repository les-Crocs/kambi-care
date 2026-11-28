import { Router } from "express";
import { CampApplicationService } from "../../../application/services/campApplicationService.js";
import { createAuthMiddleware } from "../middlewares/authMiddleware.js";
import { requireRole } from "../middlewares/requireRole.js";
import { ITokenService } from "../../../application/ports/authService.js";
import { Role } from "../../../domain/types.js";

export function createCampRouter(
  campService: CampApplicationService,
  tokenService: ITokenService
): Router {
  const router = Router();
  const auth = createAuthMiddleware(tokenService);

  // GET /camps
  router.get("/camps", auth, async (_req, res, next) => {
    try {
      const camps = await campService.listCamps();
      res.status(200).json(camps);
    } catch (err) {
      next(err);
    }
  });

  // POST /camps (Coordinator, Supervisor)
  router.post(
    "/camps",
    auth,
    requireRole(Role.CAMP_COORDINATOR, Role.SUPERVISOR),
    async (req, res, next) => {
      try {
        const user = req.user!;
        const camp = await campService.createCamp({
          ...req.body,
          actorId: user.userId,
          actorRole: user.role,
        });
        res.status(201).json(camp);
      } catch (err) {
        next(err);
      }
    }
  );

  // GET /camps/:id
  router.get("/camps/:id", auth, async (req, res, next) => {
    try {
      const campId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const camp = await campService.getCampById(campId);
      res.status(200).json(camp);
    } catch (err) {
      next(err);
    }
  });

  // POST /camps/:id/visits
  router.post(
    "/camps/:id/visits",
    auth,
    requireRole(
      Role.FRONT_DESK,
      Role.CLINICIAN,
      Role.CAMP_COORDINATOR,
      Role.SUPERVISOR
    ),
    async (req, res, next) => {
      try {
        const user = req.user!;
        const campId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const visit = await campService.recordVisit({
          ...req.body,
          campId,
          actorId: user.userId,
          actorRole: user.role,
        });
        res.status(201).json(visit);
      } catch (err) {
        next(err);
      }
    }
  );

  // POST /camps/:id/screenings (Clinician, Supervisor)
  router.post(
    "/camps/:id/screenings",
    auth,
    requireRole(Role.CLINICIAN, Role.SUPERVISOR),
    async (req, res, next) => {
      try {
        const user = req.user!;
        const screening = await campService.recordScreening({
          ...req.body,
          performedBy: user.userId,
          actorRole: user.role,
        });
        res.status(201).json(screening);
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
