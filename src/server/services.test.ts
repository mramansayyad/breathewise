import { describe, it, expect, vi, beforeEach } from "vitest";
import { AppError } from "./lib/errors.js";
import { TtlCache } from "./lib/ttlCache.js";
import { fetchJson } from "./lib/fetchJson.js";
import { executeToolCall } from "./services/ai/tools.js";
import { BREATHEWISE_SYSTEM_INSTRUCTION, PLAN_NARRATIVE_PROMPT } from "./services/ai/prompts.js";
import { getDeterministicAnswer, SUGGESTED_QUESTIONS } from "./services/ai/fallback.js";
import { FixtureAirQualityProvider } from "./services/air/fixture.js";
import { GoogleAirQualityProvider } from "./services/air/google.js";
import { OpenMeteoAirQualityProvider } from "./services/air/openMeteo.js";
import { staticAssetCacheMiddleware } from "./middleware/cacheHeaders.js";
import type { UserContext } from "../shared/types.js";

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
    sensitivities: { respiratory: true, heart: false },
    commute: { mode: "two-wheeler", kmOneWay: 8, daysPerWeek: 5, canWfh: false },
    cooking: { fuel: "lpg", hasExhaust: true },
    heating: { mode: "coal-or-wood" },
    home: { purifier: { cadrM3h: 250 }, bedroomAreaM2: 15, ceilingM: 3, windowsSealable: true },
    habits: { outdoorExercise: "morning", incenseOrCoils: true, indoorSmoking: false },
  },
  now: "2026-11-29T10:00:00Z",
  timezone: "Asia/Kolkata",
};

describe("Server Core Services & Utilities Unit Tests", () => {
  describe("AppError", () => {
    it("instantiates standard and custom error shapes", () => {
      const err = new AppError("Test error", 400, "BAD_REQUEST", true, { field: "lat" });
      expect(err.statusCode).toBe(400);
      expect(err.code).toBe("BAD_REQUEST");
      expect(err.isOperational).toBe(true);
      expect(err.details).toEqual({ field: "lat" });

      const badReq = AppError.badRequest("Bad input");
      expect(badReq.statusCode).toBe(400);

      const notFound = AppError.notFound("Resource missing");
      expect(notFound.statusCode).toBe(404);

      const rateLimit = AppError.rateLimited("Too fast");
      expect(rateLimit.statusCode).toBe(429);

      const gateway = AppError.badGateway("Upstream down");
      expect(gateway.statusCode).toBe(502);

      const internal = AppError.internal("Crash");
      expect(internal.statusCode).toBe(500);
      expect(internal.isOperational).toBe(false);
    });
  });

  describe("TtlCache", () => {
    it("handles set, get, has, ttl expiration, delete, and clear", async () => {
      const cache = new TtlCache(3);
      cache.set("a", "alpha", 50);
      cache.set("b", "bravo", 50);

      expect(cache.get("a")).toBe("alpha");
      expect(cache.has("a")).toBe(true);
      expect(cache.has("c")).toBe(false);

      // LRU eviction when exceeding maxSize
      cache.set("c", "charlie", 50);
      cache.set("d", "delta", 50);
      // 'b' should be evicted because 'a' was recently accessed
      expect(cache.get("b")).toBeUndefined();
      expect(cache.get("a")).toBe("alpha");

      // Wait for expiration
      await new Promise((r) => setTimeout(r, 60));
      expect(cache.get("a")).toBeUndefined();
      expect(cache.has("a")).toBe(false);

      // getOrSet
      const fetched = await cache.getOrSet("computed", 1000, async () => "result-val");
      expect(fetched).toBe("result-val");
      const cachedAgain = await cache.getOrSet("computed", 1000, async () => "different");
      expect(cachedAgain).toBe("result-val");

      expect(cache.size()).toBeGreaterThan(0);
      cache.delete("computed");
      expect(cache.get("computed")).toBeUndefined();

      cache.set("x", "1", 1000);
      cache.set("y", "2", 1000);
      cache.clear();
      expect(cache.size()).toBe(0);
    });
  });

  describe("fetchJson", () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    it("rejects invalid URLs and non-whitelisted hosts for SSRF prevention", async () => {
      await expect(fetchJson("not-a-url")).rejects.toThrow("Invalid URL provided");
      await expect(fetchJson("https://evil-attacker.com/data")).rejects.toThrow(
        "Forbidden external host"
      );
    });

    it("fetches JSON successfully from allowed host", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ status: "success" }),
      });
      vi.stubGlobal("fetch", mockFetch);

      const res = await fetchJson<{ status: string }>(
        "https://air-quality-api.open-meteo.com/v1/air-quality"
      );
      expect(res.status).toBe("success");
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it("retries on 500 error and throws AppError if still failing", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 502,
        text: async () => "Bad Gateway Error",
      });
      vi.stubGlobal("fetch", mockFetch);

      await expect(
        fetchJson("https://air-quality-api.open-meteo.com/v1/air-quality", {
          retries: 1,
          timeoutMs: 1000,
        })
      ).rejects.toThrow(AppError);

      expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it("throws Bad Gateway on network abort/timeout", async () => {
      const abortErr = new Error("Connection timeout");
      abortErr.name = "TimeoutError";
      const mockFetch = vi.fn().mockRejectedValue(abortErr);
      vi.stubGlobal("fetch", mockFetch);

      await expect(
        fetchJson("https://air-quality-api.open-meteo.com/v1/air-quality", {
          retries: 0,
          timeoutMs: 100,
        })
      ).rejects.toThrow("timed out");
    });
  });

  describe("Gemini Tools & Prompts", () => {
    it("formats plan narrative prompts for both en and hi", () => {
      expect(BREATHEWISE_SYSTEM_INSTRUCTION).toContain("BreatheWise");

      const enPrompt = PLAN_NARRATIVE_PROMPT("en");
      expect(enPrompt).toContain("English");

      const hiPrompt = PLAN_NARRATIVE_PROMPT("hi");
      expect(hiPrompt).toContain("Hindi");
      expect(hiPrompt).toContain("हिन्दी");
    });

    it("executes known tools safely with input validation", () => {
      // 1. getCurrentAir
      const current = executeToolCall("getCurrentAir", {}, mockContext);
      expect(current.aqi).toBe(380);
      expect(current.location).toBe("Delhi");

      // 2. getBestWindow
      const windowRes = executeToolCall("getBestWindow", { durationMin: 60 }, mockContext);
      expect(windowRes).toBeDefined();

      // 3. getPlan
      const planRes = executeToolCall("getPlan", {}, mockContext);
      expect(planRes.riskScore).toBeDefined();
      expect(planRes.exposureReduction).toBeDefined();

      // 4. estimateImpact
      const impactRes = executeToolCall(
        "estimateImpact",
        { metroDaysPerWeek: 5, purifierHoursPerDay: 12, heatingFuelSwap: true },
        mockContext
      );
      expect(impactRes.pm25ExposureReductionPct).toBeGreaterThan(0);
      expect(impactRes.plainExplanation).toBeDefined();

      // 5. Unknown tool
      const unknown = executeToolCall("unauthorizedTool", {}, mockContext);
      expect(unknown.error).toBeDefined();
    });
  });

  describe("Deterministic Fallback Answers", () => {
    it("returns relevant answers for all suggested questions in en and hi", () => {
      for (const sq of SUGGESTED_QUESTIONS) {
        const enAnswer = getDeterministicAnswer(sq.id, mockContext, "en");
        expect(enAnswer.length).toBeGreaterThan(20);

        const hiAnswer = getDeterministicAnswer(sq.id, mockContext, "hi");
        expect(hiAnswer.length).toBeGreaterThan(20);
      }

      // Default fallback
      const fallbackEn = getDeterministicAnswer("unknown-q", mockContext, "en");
      expect(fallbackEn).toContain("AQI");
    });
  });

  describe("Air Quality Providers", () => {
    it("FixtureAirQualityProvider loads local fixture files", async () => {
      const provider = new FixtureAirQualityProvider();
      const delhi = await provider.getAirQuality(28.61, 77.23);
      expect(delhi.source).toBe("fixture");
      expect(delhi.current.aqi).toBeGreaterThan(200);

      const clean = await provider.getAirQuality(0, 0);
      expect(clean.source).toBe("fixture");
      expect(clean.current.aqi).toBeLessThan(100);
    });

    it("GoogleAirQualityProvider maps responses correctly", async () => {
      const provider = new GoogleAirQualityProvider("test-key");

      const mockFetch = vi.fn().mockImplementation((url: string) => {
        if (url.includes("currentConditions:lookup")) {
          return Promise.resolve({
            ok: true,
            json: async () => ({
              indexes: [
                {
                  code: "in_naqi",
                  displayName: "India NAQI",
                  aqi: 340,
                  category: "Very Poor",
                  dominantPollutant: "pm25",
                },
              ],
              pollutants: [
                { code: "pm25", concentration: { value: 240 } },
                { code: "pm10", concentration: { value: 380 } },
              ],
              healthRecommendations: {
                generalPopulation: "Reduce prolonged outdoor exertion.",
              },
            }),
          });
        }
        if (url.includes("forecast:lookup")) {
          return Promise.resolve({
            ok: true,
            json: async () => ({
              hourlyForecast: [
                {
                  dateTime: "2026-11-29T12:00:00Z",
                  indexes: [{ aqi: 310 }],
                  pollutants: [{ code: "pm25", concentration: { value: 220 } }],
                },
              ],
            }),
          });
        }
        return Promise.reject(new Error("Unexpected URL"));
      });
      vi.stubGlobal("fetch", mockFetch);

      const snapshot = await provider.getAirQuality(28.61, 77.23);
      expect(snapshot.source).toBe("google");
      expect(snapshot.current.aqi).toBe(340);
      expect(snapshot.current.pollutants.pm25).toBe(240);
      expect(snapshot.hourly.length).toBeGreaterThanOrEqual(24);
      expect(snapshot.healthRecommendations).toBeDefined();
    });

    it("GoogleAirQualityProvider handles optional pollutants and forecast failure with synthesis", async () => {
      const provider = new GoogleAirQualityProvider("test-key");

      const mockFetch = vi.fn().mockImplementation((url: string) => {
        if (url.includes("currentConditions:lookup")) {
          return Promise.resolve({
            ok: true,
            json: async () => ({
              indexes: [],
              pollutants: [
                { code: "pm25", concentration: { value: 160 } },
                { code: "pm10", concentration: { value: 280 } },
                { code: "no2", concentration: { value: 55 } },
                { code: "o3", concentration: { value: 35 } },
                { code: "so2", concentration: { value: 15 } },
                { code: "co", concentration: { value: 1200 } },
              ],
            }),
          });
        }
        // Forecast fails
        return Promise.reject(new Error("Forecast 404"));
      });
      vi.stubGlobal("fetch", mockFetch);

      const snapshot = await provider.getAirQuality(28.61, 77.23);
      expect(snapshot.source).toBe("google");
      expect(snapshot.current.pollutants.no2).toBe(55);
      expect(snapshot.current.pollutants.o3).toBe(35);
      expect(snapshot.current.pollutants.so2).toBe(15);
      expect(snapshot.current.pollutants.co).toBe(1200);
      expect(snapshot.hourly.length).toBe(24);
    });

    it("OpenMeteoAirQualityProvider throws error when API network fails", async () => {
      const provider = new OpenMeteoAirQualityProvider();
      const mockFetch = vi.fn().mockRejectedValue(new Error("Connection refused"));
      vi.stubGlobal("fetch", mockFetch);

      await expect(provider.getAirQuality(28.61, 77.23)).rejects.toThrow();
    });

    it("OpenMeteoAirQualityProvider maps pollutants and synthesizes hourly points when < 24 returned", async () => {
      const provider = new OpenMeteoAirQualityProvider();
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          current: {
            time: "2026-11-29T10:00:00Z",
            pm2_5: 185.4,
            pm10: 290.2,
            nitrogen_dioxide: 65.2,
            ozone: 38.5,
            sulphur_dioxide: 18.2,
            carbon_monoxide: 1250,
            us_aqi: 235,
          },
          hourly: {
            time: ["2026-11-29T10:00:00Z"], // Only 1 point (< 24)
            pm2_5: [185.4],
          },
        }),
      });
      vi.stubGlobal("fetch", mockFetch);

      const snapshot = await provider.getAirQuality(28.61, 77.23);
      expect(snapshot.source).toBe("open-meteo");
      expect(snapshot.current.pollutants.no2).toBe(65.2);
      expect(snapshot.current.pollutants.o3).toBe(38.5);
      expect(snapshot.current.pollutants.so2).toBe(18.2);
      expect(snapshot.current.pollutants.co).toBe(1250);
      expect(snapshot.hourly.length).toBeGreaterThanOrEqual(24);
    });

    it("FixtureAirQualityProvider returns in-memory fallback on read error", async () => {
      const provider = new FixtureAirQualityProvider();
      // Stub getFixturePath to a non-existent path
      (provider as unknown as { getFixturePath: () => string }).getFixturePath = () =>
        "non-existent-fixture.json";

      const fallback = await provider.getAirQuality(28.61, 77.23);
      expect(fallback.source).toBe("fixture");
      expect(fallback.location.name).toBe("Offline Region");
    });
  });

  describe("Middleware & Cache Headers", () => {
    it("staticAssetCacheMiddleware sets immutable cache for hashed assets and revalidation for others", () => {
      const mockRes = {
        setHeader: vi.fn(),
      };
      const next = vi.fn();

      // Hashed asset
      staticAssetCacheMiddleware(
        { path: "/assets/index-abc12345.js" } as unknown as import("express").Request,
        mockRes as unknown as import("express").Response,
        next
      );
      expect(mockRes.setHeader).toHaveBeenCalledWith(
        "Cache-Control",
        "public, max-age=31536000, immutable"
      );

      // HTML asset
      const htmlRes = {
        setHeader: vi.fn(),
      };
      staticAssetCacheMiddleware(
        { path: "/index.html" } as unknown as import("express").Request,
        htmlRes as unknown as import("express").Response,
        next
      );
      expect(htmlRes.setHeader).toHaveBeenCalledWith("Cache-Control", "no-cache");
    });
  });

  describe("GeminiService Keyless Mode Execution", () => {
    it("generates deterministic narrative in en and hi via GeminiService", async () => {
      const { geminiService } = await import("./services/ai/gemini.js");
      const { generateAssistantPlan } = await import("../shared/engine/index.js");
      const plan = generateAssistantPlan(mockContext);

      const enRes = await geminiService.generateNarrative(
        plan,
        mockContext.air,
        mockContext.profile,
        "en"
      );
      expect(enRes.aiUsed).toBe(false);
      expect(enRes.narrative.summary).toBeDefined();

      const hiRes = await geminiService.generateNarrative(
        plan,
        mockContext.air,
        mockContext.profile,
        "hi"
      );
      expect(hiRes.aiUsed).toBe(false);
      expect(hiRes.narrative.summary).toContain("वायु");
    });

    it("streams chat answers in keyless mode", async () => {
      const { geminiService } = await import("./services/ai/gemini.js");
      const chunks: string[] = [];
      await geminiService.streamChat("q-purifier-optimal", [], mockContext, "en", (chunk) =>
        chunks.push(chunk)
      );
      expect(chunks.length).toBeGreaterThan(0);
      expect(chunks.join("")).toContain("purifier");
    });
  });

  describe("Fixture Provider Branches", () => {
    it("loads moderate and clean day fixtures based on coordinates", async () => {
      const provider = new FixtureAirQualityProvider();

      // Moderate (Mumbai coords: lat 19.07 < 21, lng 72.87 < 75)
      const moderate = await provider.getAirQuality(19.07, 72.87);
      expect(moderate.source).toBe("fixture");
      expect(moderate.current.aqi).toBeLessThan(250);

      // Clean (Bengaluru coords: lat 12.97 < 15, lng 77.59 > 75)
      const clean = await provider.getAirQuality(12.97, 77.59);
      expect(clean.source).toBe("fixture");
      expect(clean.current.aqi).toBeLessThan(100);
    });
  });

  describe("Error Handler Middleware", () => {
    it("handles non-AppError with 500 status", async () => {
      const { errorHandler } = await import("./middleware/errorHandler.js");
      const mockReq = {
        headers: {},
        originalUrl: "/test",
        method: "GET",
      } as unknown as import("express").Request;
      const jsonSpy = vi.fn();
      const mockRes = {
        status: vi.fn().mockReturnValue({ json: jsonSpy }),
      } as unknown as import("express").Response;
      const next = vi.fn();

      errorHandler(new Error("Unexpected crash"), mockReq, mockRes, next);
      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(jsonSpy).toHaveBeenCalled();
    });
  });
});
