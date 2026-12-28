import { analyzeReportUrgency } from "../../services/ai/geminiUrgency.js";
import { normalizeReportType } from "../../helper/validation.helper.js";

/**
 * POST /api/ai/analyze
 * Standalone preview endpoint to run Gemini Vision triage on an uploaded photo
 * or description before saving a report.
 */
export async function analyzePhoto(req, res) {
    const body = req.body || {};

    const result = await analyzeReportUrgency({
        file: req.file || null,
        photoDataUrl: !req.file ? body.photoUrl || "" : "",
        type: normalizeReportType(body.type) || "flood",
        area: body.area || "Karachi",
        description: body.description || "",
    });

    return res.status(200).json({
        success: true,
        status: 200,
        data: result,
    });
}
