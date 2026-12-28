import multer from "multer";

export function errorHandler(err, req, res, next) {
    // Multer upload errors (e.g. file too large)
    if (err instanceof multer.MulterError) {
        const message =
            err.code === "LIMIT_FILE_SIZE"
                ? "Uploaded photo must be 5 MB or smaller."
                : err.message;
        return res.status(400).json({
            success: false,
            status: 400,
            message,
        });
    }

    // Invalid MongoDB ObjectId
    if (err.name === "CastError") {
        return res.status(400).json({
            success: false,
            status: 400,
            message: `Invalid ${err.path}: ${err.value}`,
        });
    }

    // Mongoose schema validation error
    if (err.name === "ValidationError") {
        const details = Object.values(err.errors).map((e) => e.message);
        return res.status(400).json({
            success: false,
            status: 400,
            message: details[0] || "Validation failed",
            errors: details,
        });
    }

    const status = err.statusCode || 500;
    const message =
        status >= 500 && process.env.NODE_ENV === "production"
            ? "Internal server error"
            : err.message || "Internal server error";

    return res.status(status).json({
        success: false,
        status,
        message,
    });
}
