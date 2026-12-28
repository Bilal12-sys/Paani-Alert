import { Router } from "express";
import { getMe, login, register, updateMe } from "../../controllers/auth/auth.controller.js";
import { requireAuth } from "../../middlewares/auth/auth.middleware.js";
import { authRateLimiter } from "../../middlewares/security/rateLimit.middleware.js";

const AuthRouter = Router();

AuthRouter.post("/register", authRateLimiter, register);
AuthRouter.post("/login", authRateLimiter, login);
AuthRouter.get("/me", requireAuth, getMe);
AuthRouter.patch("/me", requireAuth, updateMe);

export default AuthRouter;
