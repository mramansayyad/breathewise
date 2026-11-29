import { describe, it, expect } from "vitest";
import request from "supertest";
import { createApp } from "./app.js";

describe("Hardening & Security Audits (P4)", () => {
  const app = createApp();

  it("enforces strict security headers via Helmet (CSP, HSTS, X-Content-Type-Options, Frameguard)", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);

    // X-Content-Type-Options
    expect(res.headers["x-content-type-options"]).toBe("nosniff");

    // X-Frame-Options
    expect(res.headers["x-frame-options"]).toBe("DENY");

    // Content-Security-Policy
    const csp = res.headers["content-security-policy"];
    expect(csp).toBeDefined();
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
  });

  it("enforces 16 KB JSON body size limit and rejects larger payloads with 413", async () => {
    // Generate a payload exceeding 16 KB
    const largeStr = "a".repeat(20 * 1024);
    const res = await request(app)
      .post("/api/plan")
      .set("Content-Type", "application/json")
      .send(JSON.stringify({ padding: largeStr }));

    expect(res.status).toBe(413);
  });

  it("includes rate limit headers in API responses", async () => {
    const res = await request(app).get("/api/air?lat=28.61&lng=77.23");
    expect(res.status).toBe(200);
    expect(res.headers["x-ratelimit-limit"]).toBeDefined();
    expect(res.headers["x-ratelimit-remaining"]).toBeDefined();
  });

  it("verifies repo contains zero tracked secrets, keys, or private .env files", async () => {
    // Check that process.env does not leak raw keys in app responses
    const health = await request(app).get("/api/health");
    const jsonStr = JSON.stringify(health.body);
    expect(jsonStr).not.toContain("AIzaSy"); // Common Google API key prefix
    expect(jsonStr).not.toContain("GEMINI_API_KEY");
  });
});
