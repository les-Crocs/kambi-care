import { Router } from "express";
import { ClaudeApplicationService } from "../../../application/services/claudeApplicationService.js";
import { createAuthMiddleware } from "../middlewares/authMiddleware.js";
import { requireRole } from "../middlewares/requireRole.js";
import { ITokenService } from "../../../application/ports/authService.js";
import { Role } from "../../../domain/types.js";
import { ValidationError } from "../../../domain/errors.js";

export function createClaudeRouter(
  claudeService: ClaudeApplicationService,
  tokenService: ITokenService
): Router {
  const router = Router();
  const auth = createAuthMiddleware(tokenService);

  // POST /claude/draft-message
  router.post(
    "/claude/draft-message",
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
        const { referralId, templateType, language } = req.body;
        if (!referralId) {
          throw new ValidationError("referralId is required");
        }
        const normalizedLang = language
          ? (String(language).toLowerCase().startsWith("sw") ? "sw" : "en")
          : undefined;
        const result = await claudeService.draftMessageForReferral({
          referralId,
          templateType,
          language: normalizedLang,
        });
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  // POST /claude/summarize-referral
  router.post(
    "/claude/summarize-referral",
    auth,
    async (req, res, next) => {
      try {
        const { referralId } = req.body;
        if (!referralId) {
          throw new ValidationError("referralId is required");
        }
        const result = await claudeService.summarizeReferral(referralId);
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  // GET /claude/operational-insights
  router.get(
    "/claude/operational-insights",
    auth,
    requireRole(Role.CAMP_COORDINATOR, Role.SUPERVISOR),
    async (_req, res, next) => {
      try {
        const result = await claudeService.getOperationalInsights();
        res.status(200).json(result);
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
