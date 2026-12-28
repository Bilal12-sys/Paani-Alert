import { TankerRequest } from "../../models/tankers/TankerRequest.js";
import {
    notifyTankerPlaced,
    notifyTankerStatusChange,
} from "../../services/email/emailService.js";
import {
    createTankerSchema,
    normalizeTankerSize,
    normalizeTankerStatus,
    updateTankerStatusSchema,
} from "../../helper/validation.helper.js";

/**
 * Attaches live 1-based queuePosition to every 'queued' request.
 * Non-queued requests (dispatched / delivered) receive queuePosition: null.
 */
export function attachQueuePositions(tankers) {
    const positions = new Map();
    return tankers.map((item) => {
        const doc = item.toObject ? item.toObject() : { ...item };
        const area = doc.area.trim().toLowerCase();
        const position = (positions.get(area) || 0) + 1;
        doc.queuePosition = doc.status === "queued" ? position : null;
        if (doc.status === "queued") positions.set(area, position);
        return doc;
    });
}

async function getQueuePosition(tanker) {
    const queued = await TankerRequest.find({ status: "queued" }).sort({ createdAt: 1, _id: 1 });
    return attachQueuePositions(queued).find((item) => String(item._id) === String(tanker._id))?.queuePosition ?? null;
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

    const tankers = await TankerRequest.find().sort({ createdAt: 1, _id: 1 });
    const allPositions = attachQueuePositions(tankers);
    const filtered = filter.status
        ? allPositions.filter((item) => item.status === filter.status)
        : allPositions;
    const isAdmin = req.user?.role === "admin";
    const viewerId = req.user ? String(req.user._id) : null;

    // Protect resident home addresses from public / non-owning callers
    const withPositions = filtered.map((item) => {
        const isOwner = viewerId && item.userId && String(item.userId) === viewerId;
        if (isAdmin || isOwner) return item;
        return {
            ...item,
            address: "Protected address",
        };
    });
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
        userId: req.user?._id || null,
    });

    const queuePosition = await getQueuePosition(tanker);

    notifyTankerPlaced({ user: req.user, tanker, queuePosition });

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

    const updated = await TankerRequest.findById(req.params.id);
    if (!updated) {
        return res.status(404).json({ success: false, message: "Tanker request not found" });
    }
    const next = { queued: "dispatched", dispatched: "delivered" };
    if (next[updated.status] !== value.status) {
        return res.status(400).json({ success: false, message: "Invalid tanker status transition." });
    }
    updated.status = value.status;
    await updated.save();

    void notifyTankerStatusChange({ tanker: updated });

    const queuePosition = updated.status === "queued" ? await getQueuePosition(updated) : null;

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
