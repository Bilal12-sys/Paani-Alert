import multer from "multer";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const storage = multer.memoryStorage();

function imageFileFilter(req, file, cb) {
    if (file.mimetype && file.mimetype.startsWith("image/")) {
        cb(null, true);
        return;
    }

    const err = new Error("Only image files (JPG, PNG, WebP) are allowed.");
    err.statusCode = 400;
    cb(err, false);
}

export const uploadPhoto = multer({
    storage,
    limits: { fileSize: MAX_FILE_SIZE_BYTES },
    fileFilter: imageFileFilter,
});
