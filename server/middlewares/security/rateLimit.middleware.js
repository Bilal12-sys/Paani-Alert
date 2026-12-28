/**
 * Lightweight, zero-dependency sliding-window rate limiter.
 * Periodically prunes expired buckets to keep memory usage bounded.
 */
export function createRateLimiter({
    windowMs = 15 * 60 * 1000,
    max = 100,
    message = "Too many requests. Please slow down and try again shortly.",
    keyGenerator,
} = {}) {
    const hits = new Map();

    const pruneInterval = setInterval(() => {
        const now = Date.now();
        for (const [key, entry] of hits.entries()) {
            if (now >= entry.resetAt) {
                hits.delete(key);
            }
        }
    }, Math.min(windowMs, 5 * 60 * 1000));
    if (typeof pruneInterval.unref === "function") {
        pruneInterval.unref();
    }

    return function rateLimitMiddleware(req, res, next) {
        if (process.env.NODE_ENV === "test") {
            return next();
        }

        const key = keyGenerator
            ? keyGenerator(req)
            : String(req.user?._id || req.ip || req.socket?.remoteAddress || "unknown");
        const now = Date.now();
        let entry = hits.get(key);

        if (!entry || now >= entry.resetAt) {
            entry = { count: 0, resetAt: now + windowMs };
            hits.set(key, entry);
        }

        entry.count += 1;
        const remaining = Math.max(0, max - entry.count);
        const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));

        res.setHeader("X-RateLimit-Limit", String(max));
        res.setHeader("X-RateLimit-Remaining", String(remaining));
        res.setHeader("X-RateLimit-Reset", String(Math.ceil(entry.resetAt / 1000)));

        if (entry.count > max) {
            res.setHeader("Retry-After", String(retryAfterSec));
            return res.status(429).json({
                success: false,
                status: 429,
                message,
            });
        }

        return next();
    };
}

export const authRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 25,
    message: "Too many authentication attempts. Please wait 15 minutes and try again.",
});

export const aiRateLimiter = createRateLimiter({
    windowMs: 5 * 60 * 1000,
    max: 20,
    message: "AI analysis rate limit reached. Please try again in a few minutes.",
});

export const writeRateLimiter = createRateLimiter({
    windowMs: 10 * 60 * 1000,
    max: 40,
    message: "Too many submissions in a short time. Please try again shortly.",
});

export const apiRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 350,
    message: "Too many requests from this client. Please try again later.",
});
