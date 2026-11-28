import { Router } from "express";
import { PatientApplicationService } from "../../../application/services/patientApplicationService.js";
import { createAuthMiddleware } from "../middlewares/authMiddleware.js";
import { requireRole } from "../middlewares/requireRole.js";
import { ITokenService } from "../../../application/ports/authService.js";
import { Role } from "../../../domain/types.js";

export function createPatientRouter(
  patientService: PatientApplicationService,
  tokenService: ITokenService
): Router {
  const router = Router();
  const auth = createAuthMiddleware(tokenService);

  // GET /patients?q=
  router.get("/patients", auth, async (req, res, next) => {
    try {
      const q = req.query.q ? String(req.query.q) : "";
      const results = await patientService.searchPatients(q);
      res.status(200).json(results);
    } catch (err) {
      next(err);
    }
  });

  // GET /patients/:id
  router.get("/patients/:id", auth, async (req, res, next) => {
    try {
      const patientId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const patient = await patientService.getPatientById(patientId);
      res.status(200).json(patient);
    } catch (err) {
      next(err);
    }
  });

  // POST /patients
  router.post(
    "/patients",
    auth,
    requireRole(
      Role.FRONT_DESK,
      Role.CLINICIAN,
      Role.CAMP_COORDINATOR,
      Role.FOLLOW_UP_OFFICER,
      Role.SUPERVISOR
    ),
    async (req, res, next) => {
      try {
        const user = req.user!;
        const patient = await patientService.registerPatient({
          ...req.body,
          actorId: user.userId,
          actorRole: user.role,
        });
        res.status(201).json(patient);
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
