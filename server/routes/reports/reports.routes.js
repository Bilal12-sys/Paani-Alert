import { Router } from "express";
import {
    createReport,
    deleteReport,
    getReportById,
    getReports,
    sendMonthlyDigest,
    updateReportStatus,
} from "../../controllers/reports/reports.controller.js";
import { optionalAuth, requireAdmin, requireAuth } from "../../middlewares/auth/auth.middleware.js";
import { writeRateLimiter } from "../../middlewares/security/rateLimit.middleware.js";
import { uploadPhoto, verifyImageMagicBytes } from "../../middlewares/upload/upload.middleware.js";

const Reportrouter = Router();

Reportrouter.get("/", optionalAuth, getReports);
Reportrouter.post("/admin/monthly-digest", requireAuth, requireAdmin, sendMonthlyDigest);
Reportrouter.get("/:id", optionalAuth, getReportById);
Reportrouter.post(
    "/",
    requireAuth,
    writeRateLimiter,
    uploadPhoto.single("photo"),
    verifyImageMagicBytes,
    createReport
);
Reportrouter.patch("/:id", requireAuth, updateReportStatus);
Reportrouter.delete("/:id", requireAuth, requireAdmin, deleteReport);

export default Reportrouter
