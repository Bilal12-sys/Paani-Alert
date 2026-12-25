import Joi from "joi";

export const KARACHI_DEFAULT_CENTER = {
    lat: 24.8607,
    lng: 67.0011,
};

export const REPORT_TYPES = ["leak", "flood"];
export const REPORT_STATUSES = ["new", "in_progress", "fixed"];
export const TANKER_SIZES = ["1000 gal", "2000 gal", "3000 gal"];
export const TANKER_STATUSES = ["queued", "dispatched", "delivered"];

export function normalizeReportType(value) {
    if (!value) return value;
    const lower = String(value).trim().toLowerCase();
    if (lower === "leak" || lower === "water leak") return "leak";
    if (lower === "flood" || lower === "flooded street") return "flood";
    return lower;
}

export function normalizeReportStatus(value) {
    if (!value) return value;
    const lower = String(value).trim().toLowerCase().replace(/[\s-]+/g, "_");
    if (lower === "new") return "new";
    if (lower === "in_progress" || lower === "inprogress") return "in_progress";
    if (lower === "fixed" || lower === "resolved") return "fixed";
    return lower;
}

export function normalizeTankerSize(value) {
    if (value === undefined || value === null) return value;
    const raw = String(value).trim().toLowerCase();
    if (raw === "1000" || raw === "1000 gal" || raw === "1000gal") return "1000 gal";
    if (raw === "2000" || raw === "2000 gal" || raw === "2000gal") return "2000 gal";
    if (raw === "3000" || raw === "3000 gal" || raw === "3000gal") return "3000 gal";
    return String(value).trim();
}

export function normalizeTankerStatus(value) {
    if (!value) return value;
    const lower = String(value).trim().toLowerCase();
    if (TANKER_STATUSES.includes(lower)) return lower;
    return lower;
}

export const createReportSchema = Joi.object({
    title: Joi.string().trim().min(3).max(160).required(),
    type: Joi.string().valid(...REPORT_TYPES).required(),
    area: Joi.string().trim().min(2).max(100).required(),
    description: Joi.string().trim().max(1000).allow("").default(""),
    lat: Joi.number().min(-90).max(90).default(KARACHI_DEFAULT_CENTER.lat),
    lng: Joi.number().min(-180).max(180).default(KARACHI_DEFAULT_CENTER.lng),
    photoUrl: Joi.string().allow("").default(""),
});

export const updateReportStatusSchema = Joi.object({
    status: Joi.string().valid(...REPORT_STATUSES).required(),
});

export const createTankerSchema = Joi.object({
    requesterName: Joi.string().trim().min(2).max(100).required(),
    area: Joi.string().trim().min(2).max(100).required(),
    address: Joi.string().trim().min(3).max(240).required(),
    tankerSize: Joi.string().valid(...TANKER_SIZES).required(),
});

export const updateTankerStatusSchema = Joi.object({
    status: Joi.string().valid(...TANKER_STATUSES).required(),
});
