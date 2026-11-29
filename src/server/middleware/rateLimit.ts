import type { Request, Response, NextFunction, RequestHandler } from "express";
import { AppError } from "../lib/errors.js";

interface RateLimitOptions {
  windowMs: number;
  max: number;
  message?: string;
}

interface ClientRecord {
  count: number;
  resetTime: number;
}

export function createRateLimiter(options: RateLimitOptions): RequestHandler {
  const { windowMs, max, message = "Too many requests. Please try again later." } = options;
  const clients = new Map<string, ClientRecord>();

  // Periodically sweep expired entries (every 2 minutes)
  const interval = setInterval(() => {
    const now = Date.now();
    for (const [ip, record] of clients.entries()) {
      if (now > record.resetTime) {
        clients.delete(ip);
      }
    }
  }, 120000);
  // Unref timer so it doesn't hold open process during tests
  if (interval.unref) interval.unref();

  return (req: Request, res: Response, next: NextFunction): void => {
    // Get client IP address
    const ip = req.ip || req.socket.remoteAddress || "unknown-ip";
    const now = Date.now();

    let record = clients.get(ip);
    if (!record || now > record.resetTime) {
      record = {
        count: 1,
        resetTime: now + windowMs,
      };
      clients.set(ip, record);
    } else {
      record.count++;
    }

    const remaining = Math.max(0, max - record.count);
    const retryAfterSec = Math.ceil((record.resetTime - now) / 1000);

    res.setHeader("X-RateLimit-Limit", max.toString());
    res.setHeader("X-RateLimit-Remaining", remaining.toString());
    res.setHeader("X-RateLimit-Reset", Math.ceil(record.resetTime / 1000).toString());

    if (record.count > max) {
      res.setHeader("Retry-After", retryAfterSec.toString());
      return next(AppError.rateLimited(message));
    }

    next();
  };
}

// 100 requests per 15 minutes per IP for general endpoints
export const generalRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: "Too many requests to BreatheWise API. Please slow down.",
});

// 20 requests per 1 minute per IP for AI plan and chat endpoints
export const sensitiveEndpointLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 20,
  message: "Rate limit reached for plan/chat generation. Please retry in 1 minute.",
});
