import { Router } from "express";
import { analyzePhoto } from "../../controllers/ai/ai.controller.js";
import { requireAuth } from "../../middlewares/auth/auth.middleware.js";
import { aiRateLimiter } from "../../middlewares/security/rateLimit.middleware.js";
import { uploadPhoto, verifyImageMagicBytes } from "../../middlewares/upload/upload.middleware.js";

const Airouter = Router();

Airouter.post(
    "/analyze",
    requireAuth,
    aiRateLimiter,
    uploadPhoto.single("photo"),
    verifyImageMagicBytes,
    analyzePhoto
);

export default Airouter
