import { RateLimiterMemory } from "rate-limiter-flexible";
import { NextRequest, NextResponse } from "next/server";

/**
 * General rate limiter: 10 requests per minute per IP.
 * Suitable for most API endpoints.
 */
const generalLimiter = new RateLimiterMemory({
  points: 10,
  duration: 60, // seconds
});

/**
 * Sensitive rate limiter: 5 requests per minute per IP.
 * Suitable for authentication and other sensitive endpoints.
 */
const sensitiveLimiter = new RateLimiterMemory({
  points: 5,
  duration: 60, // seconds
});

/**
 * Extracts the client IP from the request headers.
 * Handles proxies (x-forwarded-for) and direct connections.
 */
function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  const realIp = req.headers.get("x-real-ip");
  if (realIp) {
    return realIp.trim();
  }
  return "unknown";
}

/**
 * Applies rate limiting to a route handler.
 *
 * @param req - The incoming Next.js request.
 * @param type - `'general'` (10 req/min) or `'sensitive'` (5 req/min).
 * @returns `null` if the request is allowed, or a `NextResponse` with status 429 if the limit is exceeded.
 *
 * @example
 * export async function POST(req: NextRequest) {
 *   const limited = await applyRateLimit(req, 'general');
 *   if (limited) return limited;
 *   // ... rest of handler
 * }
 */
export async function applyRateLimit(
  req: NextRequest,
  type: "general" | "sensitive" = "general",
): Promise<NextResponse | null> {
  const limiter = type === "sensitive" ? sensitiveLimiter : generalLimiter;
  const ip = getClientIp(req);

  try {
    await limiter.consume(ip);
    return null;
  } catch {
    return NextResponse.json(
      { error: "Too many requests, please try again later." },
      { status: 429 },
    );
  }
}

