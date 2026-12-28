import jwt from "jsonwebtoken";
import { User } from "../../models/users/User.js";

function getJwtSecret() {
    const secret = process.env.JWT_SECRET?.trim();
    if (secret) return secret;
    if (process.env.NODE_ENV === "production") {
        throw new Error("JWT_SECRET environment variable must be set in production.");
    }
    return "paani-alert-dev-secret-change-me";
}

export function signToken(user) {
    return jwt.sign(
        { sub: String(user._id), role: user.role },
        getJwtSecret(),
        { expiresIn: "7d" }
    );
}

/**
 * Verifies the Bearer JWT and attaches req.user.
 */
export async function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

    if (!token) {
        return res.status(401).json({
            success: false,
            status: 401,
            message: "Please sign in to continue.",
        });
    }

    try {
        const decoded = jwt.verify(token, getJwtSecret());
        const user = await User.findById(decoded.sub);
        if (!user) {
            return res.status(401).json({
                success: false,
                status: 401,
                message: "Account not found. Please sign in again.",
            });
        }
        req.user = user;
        return next();
    } catch {
        return res.status(401).json({
            success: false,
            status: 401,
            message: "Invalid or expired session. Please sign in again.",
        });
    }
}

/**
 * Optionally verifies the Bearer JWT if present and attaches req.user.
 * Never rejects anonymous requests — used for public read endpoints that
 * redact sensitive fields for non-owners/unauthenticated callers.
 */
export async function optionalAuth(req, res, next) {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) return next();

    try {
        const decoded = jwt.verify(token, getJwtSecret());
        const user = await User.findById(decoded.sub);
        if (user) {
            req.user = user;
        }
    } catch {
        // Ignore invalid/expired token on optional auth routes
    }
    return next();
}

/**
 * Ensures the signed-in user has the admin role.
 */
export function requireAdmin(req, res, next) {
    if (!req.user || req.user.role !== "admin") {
        return res.status(403).json({
            success: false,
            status: 403,
            message: "Not allowed. Admin access required.",
        });
    }
    return next();
}
