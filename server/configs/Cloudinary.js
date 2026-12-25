import { v2 as cloudinary } from "cloudinary";
import chalk from "chalk";
import dotenv from "dotenv";

dotenv.config();

const cloudName = process.env.CLOUDINARY_NAME?.trim();
const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

export const isCloudinaryConfigured = Boolean(cloudName && apiKey && apiSecret);

if (isCloudinaryConfigured) {
    cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
    });
}

/**
 * Verifies Cloudinary configuration on server startup and logs connection status.
 */
export async function connectCloudinary() {
    if (!isCloudinaryConfigured) {
        console.warn(
            chalk.yellow("Cloudinary not fully configured — falling back to base64 data URIs.")
        );
        return false;
    }

    try {
        await cloudinary.api.ping();
        console.log(chalk.greenBright("Cloudinary connected successfully"));
        return true;
    } catch (error) {
        console.error(chalk.redBright(`Cloudinary Connection Error: ${error.message}`));
        return false;
    }
}

/**
 * Converts an uploaded image buffer into a Cloudinary URL when configured,
 * or falls back cleanly to a base64 data URI (per the Paani Alert blueprint).
 */
export async function saveUploadedPhoto(file) {
    if (!file) return "";

    const dataUri = `data:${file.mimetype};base64,${file.buffer.toString("base64")}`;

    if (!isCloudinaryConfigured) {
        return dataUri;
    }

    try {
        const uploaded = await cloudinary.uploader.upload(dataUri, {
            folder: "paani-alert/reports",
            resource_type: "image",
        });
        return uploaded.secure_url;
    } catch (error) {
        console.warn(`Cloudinary upload failed, falling back to data URI: ${error.message}`);
        return dataUri;
    }
}

export default cloudinary;
