// Simple in-memory rate limiter
interface RateLimitEntry {
    count: number;
    resetTime: number;
}

const rateLimitMap = new Map<string, RateLimitEntry>();

// Cleanup old entries periodically
setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of rateLimitMap.entries()) {
        if (now > entry.resetTime) {
            rateLimitMap.delete(key);
        }
    }
}, 60000); // Cleanup every minute

export interface RateLimitConfig {
    interval: number; // Time window in milliseconds
    maxRequests: number; // Maximum requests allowed in the window
}

/**
 * Rate limiter that tracks requests per identifier
 * @param identifier - Unique identifier (e.g., IP address, user ID)
 * @param config - Rate limit configuration
 * @returns Object with allowed boolean and remaining requests count
 */
export function rateLimit(
    identifier: string,
    config: RateLimitConfig,
): { allowed: boolean; remaining: number; resetTime: number } {
    const now = Date.now();
    const entry = rateLimitMap.get(identifier);

    if (!entry || now > entry.resetTime) {
        // First request or window has reset
        const resetTime = now + config.interval;
        rateLimitMap.set(identifier, {
            count: 1,
            resetTime,
        });
        return {
            allowed: true,
            remaining: config.maxRequests - 1,
            resetTime,
        };
    }

    if (entry.count >= config.maxRequests) {
        // Rate limit exceeded
        return {
            allowed: false,
            remaining: 0,
            resetTime: entry.resetTime,
        };
    }

    // Increment count
    entry.count += 1;
    rateLimitMap.set(identifier, entry);

    return {
        allowed: true,
        remaining: config.maxRequests - entry.count,
        resetTime: entry.resetTime,
    };
}

/**
 * Get client identifier from request headers
 */
export function getClientIdentifier(request: Request): string {
    // Try to get IP from various headers (for proxy/load balancer scenarios)
    const forwarded = request.headers.get("x-forwarded-for");
    const realIp = request.headers.get("x-real-ip");
    const cfConnectingIp = request.headers.get("cf-connecting-ip");

    // Use the first available identifier
    const ip = forwarded?.split(",")[0].trim() ||
        realIp ||
        cfConnectingIp ||
        "unknown";

    return ip;
}
