import express, { type Express } from "express";
import cors from "cors";
import compression from "compression";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

import { config } from "./config.js";
import { configureSecurityMiddleware } from "./middleware/security.js";
import { generalRateLimiter, sensitiveEndpointLimiter } from "./middleware/rateLimit.js";
import { apiNoCacheMiddleware, staticAssetCacheMiddleware } from "./middleware/cacheHeaders.js";
import { errorHandler } from "./middleware/errorHandler.js";

import { healthRouter } from "./routes/health.js";
import { airRouter } from "./routes/air.js";
import { geocodeRouter } from "./routes/geocode.js";
import { planRouter } from "./routes/plan.js";
import { chatRouter } from "./routes/chat.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp(): Express {
  const app = express();

  // Trust proxy for Google Cloud Run load balancers
  app.set("trust proxy", config.TRUST_PROXY);

  // Security Headers (Helmet with strict CSP)
  app.use(configureSecurityMiddleware());

  // CORS allowlist configuration
  app.use(
    cors({
      origin:
        config.CORS_ORIGIN === "*" ? true : config.CORS_ORIGIN.split(",").map((s) => s.trim()),
      credentials: true,
    })
  );

  // Compression with explicit bypass for SSE streaming endpoints (§8)
  app.use(
    compression({
      filter: (req, res) => {
        if (
          req.path.includes("/chat") ||
          req.headers.accept?.includes("text/event-stream") ||
          res.getHeader("Content-Type")?.toString().includes("text/event-stream")
        ) {
          return false;
        }
        return compression.filter(req, res);
      },
    })
  );

  // 16 KB strict JSON payload limit (§9 Security)
  app.use(express.json({ limit: "16kb" }));

  // Root and API health endpoints
  app.use("/health", healthRouter);
  app.use("/api/health", healthRouter);

  // API Routes with rate limits and no-cache policies
  app.use("/api", apiNoCacheMiddleware);
  app.use("/api/air", generalRateLimiter, airRouter);
  app.use("/api/geocode", generalRateLimiter, geocodeRouter);
  app.use("/api/plan", sensitiveEndpointLimiter, planRouter);
  app.use("/api/chat", sensitiveEndpointLimiter, chatRouter);

  // 404 for unmatched /api routes
  app.all("/api/{*splat}", (_req, res) => {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "API endpoint not found" } });
  });

  // Static Client Serving (Production / Cloud Run)
  const candidatePaths = [
    path.resolve(__dirname, "../client"),
    path.resolve(process.cwd(), "dist/client"),
  ];
  const clientDistPath = candidatePaths.find((p) => fs.existsSync(p));

  if (clientDistPath) {
    app.use(staticAssetCacheMiddleware);
    app.use(express.static(clientDistPath, { index: false }));
    app.get("{/*splat}", (_req, res) => {
      res.setHeader("Cache-Control", "no-cache");
      res.sendFile(path.join(clientDistPath, "index.html"));
    });
  }

  // Central Error Handler
  app.use(errorHandler);

  return app;
}
