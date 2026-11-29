import { Router } from "express";
import { LabApplicationService } from "../../../application/services/labApplicationService.js";
import { createAuthMiddleware } from "../middlewares/authMiddleware.js";
import { requireRole } from "../middlewares/requireRole.js";
import { ITokenService } from "../../../application/ports/authService.js";
import { LabOrderStatus, Role } from "../../../domain/types.js";

export function createLabRouter(
  labService: LabApplicationService,
  tokenService: ITokenService
): Router {
  const router = Router();
  const auth = createAuthMiddleware(tokenService);

  // GET /lab-orders
  router.get("/lab-orders", auth, async (req, res, next) => {
    try {
      const { referralId, patientId, status } = req.query;
      const orders = await labService.listLabOrders({
        referralId: referralId as string | undefined,
        patientId: patientId as string | undefined,
        status: status as LabOrderStatus | undefined,
      });
      res.status(200).json(orders);
    } catch (err) {
      next(err);
    }
  });

  // POST /lab-orders (Clinician, Coordinator, Supervisor)
  router.post(
    "/lab-orders",
    auth,
    requireRole(Role.CLINICIAN, Role.CAMP_COORDINATOR, Role.SUPERVISOR),
    async (req, res, next) => {
      try {
        const user = req.user!;
        const order = await labService.createLabOrder({
          referralId: req.body.referralId,
          testType: req.body.testType,
          notes: req.body.notes,
          actorId: user.userId,
          actorRole: user.role,
        });
        res.status(201).json(order);
      } catch (err) {
        next(err);
      }
    }
  );

  // GET /lab-orders/:id
  router.get("/lab-orders/:id", auth, async (req, res, next) => {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const order = await labService.getLabOrderById(id);
      res.status(200).json(order);
    } catch (err) {
      next(err);
    }
  });

  // PATCH /lab-orders/:id (Update sample collected, result ready, or patient notified)
  router.patch("/lab-orders/:id", auth, async (req, res, next) => {
    try {
      const user = req.user!;
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const { action, resultValue, interpretation } = req.body;

      let updated;
      if (action === "SAMPLE_COLLECTED") {
        updated = await labService.recordSampleCollected(id, user.userId, user.role);
      } else if (action === "RESULT_READY") {
        updated = await labService.recordResult(
          id,
          { resultValue, interpretation },
          user.userId,
          user.role
        );
      } else if (action === "PATIENT_NOTIFIED") {
        updated = await labService.recordPatientNotified(id, user.userId, user.role);
      } else {
        res.status(400).json({
          error: {
            code: "INVALID_ACTION",
            message: "Action must be SAMPLE_COLLECTED, RESULT_READY, or PATIENT_NOTIFIED",
          },
        });
        return;
      }

      res.status(200).json(updated);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
