import type { Request, Response, NextFunction } from "express";

export function apiNoCacheMiddleware(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  next();
}

export function staticAssetCacheMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (req.path.startsWith("/assets/") || req.path.match(/\.[a-f0-9]{8}\./)) {
    // Vite hashed assets
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  } else if (req.path === "/" || req.path.endsWith(".html")) {
    // HTML shells
    res.setHeader("Cache-Control", "no-cache");
  }
  next();
}
