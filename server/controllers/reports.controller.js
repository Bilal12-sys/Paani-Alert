import { Report } from "../models/Report.js";
import { saveUploadedPhoto } from "../configs/Cloudinary.js";
import { analyzeReportUrgency } from "../services/geminiUrgency.js";
import {
    createReportSchema,
    normalizeReportStatus,
    normalizeReportType,
    updateReportStatusSchema,
} from "../helper/validation.helper.js";

/**
 * GET /api/reports
 * Fetch all reports with optional ?status=new|in_progress|fixed and ?sort=newest|urgency.
 */
export async function getReports(req, res) {
    const filter = {};

    if (req.query.status) {
        const normalizedStatus = normalizeReportStatus(req.query.status);
        if (!["new", "in_progress", "fixed"].includes(normalizedStatus)) {
            return res.status(400).json({
                success: false,
                status: 400,
                message: "Invalid status filter. Use 'new', 'in_progress', or 'fixed'.",
            });
        }
        filter.status = normalizedStatus;
    }

    const sortBy =
        String(req.query.sort || "newest").toLowerCase() === "urgency"
            ? { urgencyScore: -1, createdAt: -1 }
            : { createdAt: -1 };

    const reports = await Report.find(filter).sort(sortBy);

    return res.status(200).json({
        success: true,
        status: 200,
        count: reports.length,
        data: reports,
    });
}

/**
 * GET /api/reports/:id
 * Fetch a single report by MongoDB ID.
 */
export async function getReportById(req, res) {
    const report = await Report.findById(req.params.id);

    if (!report) {
        return res.status(404).json({
            success: false,
            status: 404,
            message: "Report not found",
        });
    }

    return res.status(200).json({
        success: true,
        status: 200,
        data: report,
    });
}

/**
 * POST /api/reports
 * Accepts multipart/form-data (with optional 'photo' file) or JSON body.
 * Runs Gemini Vision urgency scoring, persists photo, and saves report in MongoDB.
 */
export async function createReport(req, res) {
    const body = req.body || {};

    const payload = {
        title: body.title,
        type: normalizeReportType(body.type),
        area: body.area,
        description: body.description ?? "",
        lat: body.lat !== undefined && body.lat !== "" ? Number(body.lat) : undefined,
        lng: body.lng !== undefined && body.lng !== "" ? Number(body.lng) : undefined,
        photoUrl: body.photoUrl ?? "",
    };

    const { error, value } = createReportSchema.validate(payload, {
        abortEarly: false,
        stripUnknown: true,
    });

    if (error) {
        return res.status(400).json({
            success: false,
            status: 400,
            message: error.details[0].message,
            errors: error.details.map((d) => d.message),
        });
    }

    // Store uploaded image via Cloudinary (if configured) or as base64 data URI
    const finalPhotoUrl = req.file
        ? await saveUploadedPhoto(req.file)
        : value.photoUrl;

    // Run Gemini Vision urgency analysis (always safe via built-in fallback)
    const aiResult = await analyzeReportUrgency({
        file: req.file || null,
        photoDataUrl: !req.file ? finalPhotoUrl : "",
        type: value.type,
        area: value.area,
        description: value.description,
    });

    const report = await Report.create({
        title: value.title,
        type: value.type,
        area: value.area,
        description: value.description,
        lat: value.lat,
        lng: value.lng,
        photoUrl: finalPhotoUrl,
        status: "new",
        urgencyScore: aiResult.urgencyScore,
        urgencyLevel: aiResult.urgencyLevel,
        issueDetected: aiResult.issueDetected,
        aiReason: aiResult.reason,
        recommendedAction: aiResult.recommendedAction,
        aiSource: aiResult.aiSource,
    });

    return res.status(201).json({
        success: true,
        status: 201,
        message: "Report submitted successfully",
        data: report,
    });
}

/**
 * PATCH /api/reports/:id
 * Update a report status: new -> in_progress -> fixed.
 */
export async function updateReportStatus(req, res) {
    const normalizedStatus = normalizeReportStatus(req.body?.status);

    const { error, value } = updateReportStatusSchema.validate(
        { status: normalizedStatus },
        { abortEarly: false }
    );

    if (error) {
        return res.status(400).json({
            success: false,
            status: 400,
            message: "Status must be 'new', 'in_progress', or 'fixed'.",
        });
    }

    const updatedReport = await Report.findByIdAndUpdate(
        req.params.id,
        { status: value.status },
        { returnDocument: "after", runValidators: true }
    );

    if (!updatedReport) {
        return res.status(404).json({
            success: false,
            status: 404,
            message: "Report not found",
        });
    }

    return res.status(200).json({
        success: true,
        status: 200,
        message: `Report status updated to '${updatedReport.status}'`,
        data: updatedReport,
    });
}

/**
 * DELETE /api/reports/:id
 * Delete a report by ID.
 */
export async function deleteReport(req, res) {
    const deleted = await Report.findByIdAndDelete(req.params.id);

    if (!deleted) {
        return res.status(404).json({
            success: false,
            status: 404,
            message: "Report not found",
        });
    }

    return res.status(200).json({
        success: true,
        status: 200,
        message: "Report deleted successfully",
        data: deleted,
    });
}
