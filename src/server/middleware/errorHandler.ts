import type { Request, Response, NextFunction } from "express";
import crypto from "node:crypto";
import { AppError } from "../lib/errors.js";
import { logger } from "../lib/logger.js";
import { config } from "../config.js";

export function errorHandler(err: Error, req: Request, res: Response, _next: NextFunction): void {
  const requestId = (req.headers["x-request-id"] as string) || crypto.randomUUID();

  if (err instanceof AppError) {
    logger.warn(
      {
        requestId,
        url: req.originalUrl,
        method: req.method,
        statusCode: err.statusCode,
        code: err.code,
        message: err.message,
      },
      "Application operational error handled"
    );

    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        requestId,
        details: err.details,
      },
    });
    return;
  }

  // Handle Express body-parser entity too large (payload > 16 KB)
  if ("type" in err && (err as { type?: string }).type === "entity.too.large") {
    res.status(413).json({
      error: {
        code: "PAYLOAD_TOO_LARGE",
        message: "Request payload exceeds the maximum 16 KB limit.",
        requestId,
      },
    });
    return;
  }

  // Unexpected system error
  logger.error(
    {
      requestId,
      url: req.originalUrl,
      method: req.method,
      err: {
        message: err.message,
        stack: config.NODE_ENV === "development" ? err.stack : undefined,
      },
    },
    "Unhandled unexpected server error"
  );

  res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message:
        config.NODE_ENV === "development"
          ? err.message
          : "An unexpected error occurred. Please try again later.",
      requestId,
    },
  });
}
