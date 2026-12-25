import { Router } from "express";
import {
    createReport,
    deleteReport,
    getReportById,
    getReports,
    updateReportStatus,
} from "../controllers/reports.controller.js";
import { uploadPhoto } from "../middlewares/upload.middleware.js";

const Reportrouter = Router();

Reportrouter.get("/", getReports);
Reportrouter.get("/:id", getReportById);
Reportrouter.post("/", uploadPhoto.single("photo"), createReport);
Reportrouter.patch("/:id", updateReportStatus);
Reportrouter.delete("/:id", deleteReport);

export default Reportrouter
