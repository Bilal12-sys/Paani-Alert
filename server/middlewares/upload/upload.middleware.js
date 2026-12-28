import multer from "multer";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const storage = multer.memoryStorage();

const ALLOWED_IMAGE_MIME_TYPES = new Set([
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif",
]);

function imageFileFilter(req, file, cb) {
    if (file.mimetype && ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype.toLowerCase())) {
        cb(null, true);
        return;
    }

    const err = new Error("Only JPG, PNG, WebP, or GIF image files are allowed.");
    err.statusCode = 400;
    cb(err, false);
}

export const uploadPhoto = multer({
    storage,
    limits: { fileSize: MAX_FILE_SIZE_BYTES },
    fileFilter: imageFileFilter,
});

function hasValidImageMagicBytes(buffer) {
    if (!buffer || buffer.length < 12) return false;

    // JPEG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        return true;
    }

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
    ) {
        return true;
    }

    // GIF: 47 49 46 38 (GIF87a / GIF89a)
    if (
        buffer[0] === 0x47 &&
        buffer[1] === 0x49 &&
        buffer[2] === 0x46 &&
        buffer[3] === 0x38
    ) {
        return true;
    }

    // WebP: "RIFF"...."WEBP"
    if (
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
    ) {
        return true;
    }

    return false;
}

/**
 * Verifies actual file header bytes (magic bytes) so renamed non-image files
 * cannot bypass the MIME filter.
 */
export function verifyImageMagicBytes(req, res, next) {
    if (!req.file) return next();
    if (!hasValidImageMagicBytes(req.file.buffer)) {
        return res.status(400).json({
            success: false,
            status: 400,
            message: "Uploaded file is not a valid JPG, PNG, WebP, or GIF image.",
        });
    }
    return next();
}
