import express from "express";
import cors from "cors";
import helmet from "helmet";
import { Notfound } from "./utils/notfound.utils.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import Airouter from "./routes/ai.routes.js";
import Tankerouter from "./routes/tankers.routes.js";
import Reportrouter from "./routes/reports.routes.js";

export function createApp() {
    const app = express();

    app.use(cors());
    app.use(helmet({ crossOriginResourcePolicy: false }));
    app.use(express.json({ limit: "10mb" }));
    app.use(express.urlencoded({ extended: true, limit: "10mb" }));

    app.get("/", (req, res) => {
        res.status(200).json({
            success: true,
            status: 200,
            message: "Paani Alert API Server is running",
            endpoints: {
                reports: "/api/reports",
                tankers: "/api/tankers",
                aiAnalyze: "/api/ai/analyze",
            },
        });
    });

    app.use("/api/reports", Reportrouter);
    app.use("/api/tankers", Tankerouter);
    app.use("/api/ai", Airouter);
    app.use(Notfound);
    app.use(errorHandler);

    return app;
}

export default createApp();
