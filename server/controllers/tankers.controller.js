import { TankerRequest } from "../models/TankerRequest.js";
import {
    createTankerSchema,
    normalizeTankerSize,
    normalizeTankerStatus,
    updateTankerStatusSchema,
} from "../helper/validation.helper.js";

/**
 * Attaches live 1-based queuePosition to every 'queued' request.
 * Non-queued requests (dispatched / delivered) receive queuePosition: null.
 */
function attachQueuePositions(tankers) {
    let queueCounter = 0;

    return tankers.map((item) => {
        const doc = item.toObject ? item.toObject() : { ...item };
        if (doc.status === "queued") {
            queueCounter += 1;
            doc.queuePosition = queueCounter;
        } else {
            doc.queuePosition = null;
        }
        return doc;
    });
}

/**
 * GET /api/tankers
 * List tanker requests sorted by createdAt ascending with live queuePosition.
 * Optional ?status=queued|dispatched|delivered filter.
 */
export async function getTankers(req, res) {
    const filter = {};

    if (req.query.status) {
        const normalizedStatus = normalizeTankerStatus(req.query.status);
        if (!["queued", "dispatched", "delivered"].includes(normalizedStatus)) {
            return res.status(400).json({
                success: false,
                status: 400,
                message: "Invalid status filter. Use 'queued', 'dispatched', or 'delivered'.",
            });
        }
        filter.status = normalizedStatus;
    }

    const tankers = await TankerRequest.find(filter).sort({ createdAt: 1 });
    const withPositions = attachQueuePositions(tankers);
    const totalQueued = withPositions.filter((item) => item.status === "queued").length;

    return res.status(200).json({
        success: true,
        status: 200,
        count: withPositions.length,
        totalQueued,
        data: withPositions,
    });
}

/**
 * POST /api/tankers
 * Save a new tanker request and return its live queuePosition
 * (count of earlier queued requests + 1).
 */
export async function createTankerRequest(req, res) {
    const body = req.body || {};

    const payload = {
        requesterName: body.requesterName ?? body.name,
        area: body.area,
        address: body.address,
        tankerSize: normalizeTankerSize(body.tankerSize ?? body.size),
    };

    const { error, value } = createTankerSchema.validate(payload, {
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

    const tanker = await TankerRequest.create({
        ...value,
        status: "queued",
    });

    // Calculate live position from all earlier queued requests + 1
    const earlierQueuedCount = await TankerRequest.countDocuments({
        status: "queued",
        createdAt: { $lt: tanker.createdAt },
    });
    const queuePosition = earlierQueuedCount + 1;

    return res.status(201).json({
        success: true,
        status: 201,
        message: `Tanker request queued at position #${queuePosition}`,
        queuePosition,
        data: {
            ...tanker.toObject(),
            queuePosition,
        },
    });
}

/**
 * PATCH /api/tankers/:id
 * Update tanker status: queued -> dispatched -> delivered.
 */
export async function updateTankerStatus(req, res) {
    const normalizedStatus = normalizeTankerStatus(req.body?.status);

    const { error, value } = updateTankerStatusSchema.validate(
        { status: normalizedStatus },
        { abortEarly: false }
    );

    if (error) {
        return res.status(400).json({
            success: false,
            status: 400,
            message: "Status must be 'queued', 'dispatched', or 'delivered'.",
        });
    }

    const updated = await TankerRequest.findByIdAndUpdate(
        req.params.id,
        { status: value.status },
        { returnDocument: "after", runValidators: true }
    );

    if (!updated) {
        return res.status(404).json({
            success: false,
            status: 404,
            message: "Tanker request not found",
        });
    }

    let queuePosition = null;
    if (updated.status === "queued") {
        const earlierQueuedCount = await TankerRequest.countDocuments({
            status: "queued",
            createdAt: { $lt: updated.createdAt },
        });
        queuePosition = earlierQueuedCount + 1;
    }

    return res.status(200).json({
        success: true,
        status: 200,
        message: `Tanker status updated to '${updated.status}'`,
        data: {
            ...updated.toObject(),
            queuePosition,
        },
    });
}

/**
 * DELETE /api/tankers/:id
 * Delete a tanker request by ID.
 */
export async function deleteTankerRequest(req, res) {
    const deleted = await TankerRequest.findByIdAndDelete(req.params.id);

    if (!deleted) {
        return res.status(404).json({
            success: false,
            status: 404,
            message: "Tanker request not found",
        });
    }

    return res.status(200).json({
        success: true,
        status: 200,
        message: "Tanker request deleted successfully",
        data: deleted,
    });
}
