import { Router } from "express";
import {
    createTankerRequest,
    deleteTankerRequest,
    getTankers,
    updateTankerStatus,
} from "../../controllers/tankers/tankers.controller.js";
import { optionalAuth, requireAdmin, requireAuth } from "../../middlewares/auth/auth.middleware.js";
import { writeRateLimiter } from "../../middlewares/security/rateLimit.middleware.js";

const Tankerouter = Router();

Tankerouter.get("/", optionalAuth, getTankers);
Tankerouter.post("/", requireAuth, writeRateLimiter, createTankerRequest);
Tankerouter.patch("/:id", requireAuth, requireAdmin, updateTankerStatus);
Tankerouter.delete("/:id", requireAuth, requireAdmin, deleteTankerRequest);

export default Tankerouter
