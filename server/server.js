import dotenv from "dotenv";
import chalk from "chalk";
import { pathToFileURL } from "node:url";
import connectDB from "./configs/MongoDB.js";
import { connectCloudinary } from "./configs/Cloudinary.js";
import app from "./app.js";

dotenv.config();

const PORT = process.env.PORT || 5000;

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

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    await startServer();
}
