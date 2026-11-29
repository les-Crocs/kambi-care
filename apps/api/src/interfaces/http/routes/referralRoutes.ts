import { Router } from "express";
import { ReferralApplicationService } from "../../../application/services/referralApplicationService.js";
import { createAuthMiddleware } from "../middlewares/authMiddleware.js";
import { requireRole } from "../middlewares/requireRole.js";
import { ITokenService } from "../../../application/ports/authService.js";
import { ReferralStatus, Role } from "../../../domain/types.js";

export function createReferralRouter(
  referralService: ReferralApplicationService,
  tokenService: ITokenService
): Router {
  const router = Router();
  const auth = createAuthMiddleware(tokenService);

  // GET /queue/today
  router.get(
    "/queue/today",
    auth,
    async (req, res, next) => {
      try {
        const targetDate = req.query.date ? new Date(String(req.query.date)) : new Date();
        const result = await referralService.getTodayQueue(targetDate);
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  // Alias GET /follow-up/queue to /queue/today for frontend compatibility
  router.get(
    "/follow-up/queue",
    auth,
    async (req, res, next) => {
      try {
        const targetDate = req.query.date ? new Date(String(req.query.date)) : new Date();
        const result = await referralService.getTodayQueue(targetDate);
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  // GET /outreach/summary: counts for the outreach dashboard (any authenticated staff)
  router.get(
    "/outreach/summary",
    auth,
    async (_req, res, next) => {
      try {
        res.status(200).json(await referralService.getOutreachSummary());
      } catch (err) {
        next(err);
      }
    }
  );

  // GET /referrals
  router.get(
    "/referrals",
    auth,
    async (req, res, next) => {
      try {
        const { status, camp, serviceLine, assignedOfficerId, patientId } = req.query;
        const filter = {
          status: status as ReferralStatus | undefined,
          campId: camp as string | undefined,
          serviceLine: serviceLine as string | undefined,
          assignedOfficerId: assignedOfficerId as string | undefined,
          patientId: patientId as string | undefined,
        };
        const items = await referralService.listReferrals(filter);
        res.status(200).json(items);
      } catch (err) {
        next(err);
      }
    }
  );

  // POST /referrals (Create referral: Clinician, Camp Coordinator, Supervisor)
  router.post(
    "/referrals",
    auth,
    requireRole(Role.CLINICIAN, Role.CAMP_COORDINATOR, Role.SUPERVISOR),
    async (req, res, next) => {
      try {
        const user = req.user!;
        const referral = await referralService.createReferral({
          ...req.body,
          actorId: user.userId,
          actorRole: user.role,
        });
        res.status(201).json(referral);
      } catch (err) {
        next(err);
      }
    }
  );

  // GET /referrals/:id
  router.get(
    "/referrals/:id",
    auth,
    async (req, res, next) => {
      try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const details = await referralService.getReferralById(id);
        res.status(200).json(details);
      } catch (err) {
        next(err);
      }
    }
  );

  // POST /referrals/:id/contact-attempts (Follow-up Officer, Coordinator, Supervisor)
  router.post(
    "/referrals/:id/contact-attempts",
    auth,
    requireRole(Role.FOLLOW_UP_OFFICER, Role.CAMP_COORDINATOR, Role.SUPERVISOR),
    async (req, res, next) => {
      try {
        const user = req.user!;
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const result = await referralService.recordContactAttempt(
          id,
          user.userId,
          user.role,
          req.body
        );
        res.status(201).json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  // POST /referrals/:id/booking (Book slot: Front Desk, Follow-up Officer, Coordinator, Supervisor)
  router.post(
    "/referrals/:id/booking",
    auth,
    requireRole(Role.FRONT_DESK, Role.FOLLOW_UP_OFFICER, Role.CAMP_COORDINATOR, Role.SUPERVISOR),
    async (req, res, next) => {
      try {
        const user = req.user!;
        const { slotId } = req.body;
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const result = await referralService.bookAppointment(
          id,
          slotId,
          user.userId,
          user.role
        );
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  // POST /referrals/:id/assign (Assign officer: Camp Coordinator, Supervisor)
  router.post(
    "/referrals/:id/assign",
    auth,
    requireRole(Role.CAMP_COORDINATOR, Role.SUPERVISOR),
    async (req, res, next) => {
      try {
        const user = req.user!;
        const { officerId } = req.body;
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const result = await referralService.assignOfficer(
          id,
          officerId,
          user.userId,
          user.role
        );
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  // PATCH /referrals/:id/status
  router.patch(
    "/referrals/:id/status",
    auth,
    requireRole(
      Role.FOLLOW_UP_OFFICER,
      Role.FRONT_DESK,
      Role.CLINICIAN,
      Role.CAMP_COORDINATOR,
      Role.SUPERVISOR
    ),
    async (req, res, next) => {
      try {
        const user = req.user!;
        const { status, reason } = req.body;
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const result = await referralService.updateStatus(
          id,
          status,
          reason,
          user.userId,
          user.role
        );
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  // POST /referrals/:id/booking/cancel
  router.post(
    "/referrals/:id/booking/cancel",
    auth,
    requireRole(Role.FRONT_DESK, Role.FOLLOW_UP_OFFICER, Role.CAMP_COORDINATOR, Role.SUPERVISOR),
    async (req, res, next) => {
      try {
        const user = req.user!;
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const result = await referralService.cancelAppointment(
          id,
          req.body.reason,
          user.userId,
          user.role
        );
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  // POST /referrals/:id/booking/reschedule
  router.post(
    "/referrals/:id/booking/reschedule",
    auth,
    requireRole(Role.FRONT_DESK, Role.FOLLOW_UP_OFFICER, Role.CAMP_COORDINATOR, Role.SUPERVISOR),
    async (req, res, next) => {
      try {
        const user = req.user!;
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const result = await referralService.rescheduleAppointment(
          id,
          req.body.newSlotId,
          req.body.reason,
          user.userId,
          user.role
        );
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  // POST /referrals/:id/no-show
  router.post(
    "/referrals/:id/no-show",
    auth,
    requireRole(Role.FRONT_DESK, Role.FOLLOW_UP_OFFICER, Role.CAMP_COORDINATOR, Role.SUPERVISOR),
    async (req, res, next) => {
      try {
        const user = req.user!;
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const result = await referralService.recordNoShow(
          id,
          req.body.reason,
          user.userId,
          user.role
        );
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  // POST /referrals/:id/escalate
  router.post(
    "/referrals/:id/escalate",
    auth,
    async (req, res, next) => {
      try {
        const user = req.user!;
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const result = await referralService.escalateReferral(
          id,
          req.body.reason,
          user.userId,
          user.role
        );
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  // GET /referrals/:id/communications
  router.get(
    "/referrals/:id/communications",
    auth,
    async (req, res, next) => {
      try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const logs = await referralService.getCommunications(id);
        res.status(200).json(logs);
      } catch (err) {
        next(err);
      }
    }
  );

  // POST /referrals/:id/communications
  router.post(
    "/referrals/:id/communications",
    auth,
    requireRole(Role.FOLLOW_UP_OFFICER, Role.CAMP_COORDINATOR, Role.SUPERVISOR),
    async (req, res, next) => {
      try {
        const user = req.user!;
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const log = await referralService.sendCommunication(
          id,
          req.body,
          user.userId,
          user.role
        );
        res.status(201).json(log);
      } catch (err) {
        next(err);
      }
    }
  );

  // GET /metrics/follow-up
  router.get(
    "/metrics/follow-up",
    auth,
    async (_req, res, next) => {
      try {
        const metrics = await referralService.getSuccessMetrics();
        res.status(200).json(metrics);
      } catch (err) {
        next(err);
      }
    }
  );

  // POST /jobs/evaluate-overdue
  router.post(
    "/jobs/evaluate-overdue",
    auth,
    requireRole(Role.CAMP_COORDINATOR, Role.SUPERVISOR),
    async (_req, res, next) => {
      try {
        const result = await referralService.evaluateOverdueReferrals();
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
