import { Router } from "express";
import { AuthApplicationService } from "../../../application/services/authApplicationService.js";
import { createAuthMiddleware } from "../middlewares/authMiddleware.js";
import { ITokenService } from "../../../application/ports/authService.js";

export function createAuthRouter(
  authService: AuthApplicationService,
  tokenService: ITokenService
): Router {
  const router = Router();
  const authMiddleware = createAuthMiddleware(tokenService);

  router.post("/login", async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const result = await authService.login(email, password);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.get("/me", authMiddleware, (req, res) => {
    res.status(200).json({ user: req.user });
  });

  return router;
}
