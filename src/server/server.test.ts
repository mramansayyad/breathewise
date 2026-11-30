import { describe, it, expect } from "vitest";
import request from "supertest";
import { createApp } from "./app.js";
import type { UserContext } from "../shared/types.js";

const app = createApp();

const mockContext: UserContext = {
  air: {
    location: { lat: 28.61, lng: 77.23, name: "Delhi", timezone: "Asia/Kolkata" },
    current: {
      aqi: 380,
      category: "Severe",
      indexName: "India NAQI",
      dominantPollutant: "pm25",
      pollutants: { pm25: 280, pm10: 420 },
    },
    hourly: [
      { time: "2026-11-29T12:00:00+05:30", pm25: 180, aqi: 270 },
      { time: "2026-11-29T13:00:00+05:30", pm25: 175, aqi: 265 },
    ],
    source: "fixture",
    fetchedAt: "2026-11-29T08:00:00.000Z",
  },
  profile: {
    members: { under5: 1, age6to17: 0, adults: 2, age65plus: 0, pregnant: false },
    sensitivities: { respiratory: false, heart: false },
    commute: { mode: "two-wheeler", kmOneWay: 8, daysPerWeek: 5, canWfh: false },
    cooking: { fuel: "lpg", hasExhaust: true },
    heating: { mode: "none" },
    home: { purifier: { cadrM3h: 250 }, bedroomAreaM2: 15, ceilingM: 3, windowsSealable: true },
    habits: { outdoorExercise: "morning", incenseOrCoils: false, indoorSmoking: false },
  },
  now: "2026-11-29T10:00:00Z",
  timezone: "Asia/Kolkata",
};

describe("Server Integration & API Endpoints (Supertest)", () => {
  describe("GET /health", () => {
    it("returns 200 with service health metadata", async () => {
      const res = await request(app).get("/health");
      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ok");
      expect(res.body.service).toBe("breathewise-api");
    });
  });

  describe("Security Headers", () => {
    it("enforces strict CSP, nosniff, and HSTS headers on all responses", async () => {
      const res = await request(app).get("/health");
      expect(res.headers["content-security-policy"]).toBeDefined();
      expect(res.headers["content-security-policy"]).toContain("default-src 'self'");
      expect(res.headers["x-content-type-options"]).toBe("nosniff");
      expect(res.headers["strict-transport-security"]).toBeDefined();
    });
  });

  describe("GET /api/air", () => {
    it("returns air quality snapshot for valid coordinates in keyless mode", async () => {
      const res = await request(app).get("/api/air?lat=28.61&lng=77.23");
      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
      expect(res.body.data.current.aqi).toBeGreaterThan(0);
      expect(res.body.attribution).toBeDefined();
    });

    it("rejects out-of-range coordinates with 400 Bad Request", async () => {
      const res = await request(app).get("/api/air?lat=120&lng=77.23");
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("BAD_REQUEST");
    });
  });

  describe("GET /api/geocode", () => {
    it("validates query length and rejects short queries with 400", async () => {
      const res = await request(app).get("/api/geocode?q=a");
      expect(res.status).toBe(400);
    });

    it("accepts valid search queries", async () => {
      const res = await request(app).get("/api/geocode?q=Delhi");
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  describe("POST /api/plan", () => {
    it("rejects invalid request body with 400 Bad Request", async () => {
      const res = await request(app).post("/api/plan").send({ invalid: "payload" });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("BAD_REQUEST");
    });

    it("generates full decision plan and grounded narrative in keyless mode", async () => {
      const res = await request(app).post("/api/plan").send({
        context: mockContext,
        language: "en",
      });

      expect(res.status).toBe(200);
      expect(res.body.plan).toBeDefined();
      expect(res.body.plan.risk.score).toBeGreaterThan(0);
      expect(res.body.narrative).toBeDefined();
      expect(res.body.narrative.summary).toContain("380");
      expect(res.body.aiUsed).toBe(false); // Keyless mode uses deterministic engine
      expect(res.body.dataAttribution).toBeDefined();
    });

    it("generates plan in Hindi when requested", async () => {
      const res = await request(app).post("/api/plan").send({
        context: mockContext,
        language: "hi",
      });

      expect(res.status).toBe(200);
      expect(res.body.narrative.summary).toContain("वायु गुणवत्ता");
    });
  });

  describe("POST /api/chat", () => {
    it("rejects invalid chat payload with 400 Bad Request", async () => {
      const res = await request(app).post("/api/chat").send({ invalid: "data" });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("BAD_REQUEST");
    });

    it("streams responses via Server-Sent Events (SSE)", async () => {
      const chunks: string[] = [];
      await new Promise<void>((resolve, reject) => {
        request(app)
          .post("/api/chat")
          .set("Accept", "text/event-stream")
          .send({
            message: "q-best-window",
            history: [],
            context: mockContext,
            language: "en",
          })
          .buffer(true)
          .parse((res, callback) => {
            let data = "";
            res.setEncoding("utf8");
            res.on("data", (chunk) => {
              data += chunk;
              chunks.push(chunk as string);
            });
            res.on("end", () => {
              callback(null, data);
            });
          })
          .end((err, res) => {
            if (err) return reject(err);
            expect(res.status).toBe(200);
            expect(res.headers["content-type"]).toContain("text/event-stream");
            expect(chunks.join("")).toContain("data:");
            expect(chunks.join("")).toContain("[DONE]");
            resolve();
          });
      });
    });
  });

  describe("Payload Limits & Error Handling", () => {
    it("rejects oversized request bodies exceeding 16 KB with 413 or 400", async () => {
      const oversizedPayload = {
        context: mockContext,
        padding: "x".repeat(20 * 1024), // 20 KB
      };

      const res = await request(app).post("/api/plan").send(oversizedPayload);
      expect([400, 413]).toContain(res.status);
    });
  });
});
