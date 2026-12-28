import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import chalk from "chalk";
import { pathToFileURL } from "node:url";
import { Notfound } from "./utils/notfound.utils.js";
import { errorHandler } from "./middlewares/error/error.middleware.js";
import { apiRateLimiter } from "./middlewares/security/rateLimit.middleware.js";
import Airouter from "./routes/ai/ai.routes.js";
import AuthRouter from "./routes/auth/auth.routes.js";
import Tankerouter from "./routes/tankers/tankers.routes.js";
import Reportrouter from "./routes/reports/reports.routes.js";
import connectDB from "./configs/MongoDB.js";
import { connectCloudinary } from "./configs/Cloudinary.js";

dotenv.config();

const PORT = process.env.PORT || 5000;
export const app = express();

const allowedOrigins = new Set(
    [
        "http://localhost:5173",
        "http://localhost:4173",
        "http://127.0.0.1:5173",
        "https://client-01skddm.vercel.app",
        ...(process.env.CLIENT_URL || "")
            .split(",")
            .map((o) => o.trim().replace(/\/+$/, ""))
            .filter(Boolean),
    ]
);

app.use(
    cors({
        origin(origin, callback) {
            if (!origin || allowedOrigins.has(origin)) {
                return callback(null, true);
            }
            return callback(new Error("Origin not allowed by CORS"));
        },
        credentials: true,
    })
);
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        status: 200,
        message: "Paani Alert API Server is running",
        endpoints: {
            auth: "/api/auth",
            reports: "/api/reports",
            tankers: "/api/tankers",
            aiAnalyze: "/api/ai/analyze",
        },
    });
});

app.use("/api", apiRateLimiter);
app.use("/api/auth", AuthRouter);
app.use("/api/reports", Reportrouter);
app.use("/api/tankers", Tankerouter);
app.use("/api/ai", Airouter);
app.use(Notfound);
app.use(errorHandler);

export async function startServer() {
    try {
        await connectDB();
        await connectCloudinary();

        return app.listen(PORT, () => {
            console.log(chalk.green(`Paani Alert server running on http://localhost:${PORT}`));
        });
    } catch (error) {
        console.error(chalk.red(`Server startup error: ${error.message}`));
        process.exitCode = 1;
        return null;
    }
}

const isMainModule =
    process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
    startServer();
}

export default app;

