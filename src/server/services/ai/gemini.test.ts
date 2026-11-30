import { describe, it, expect, vi, beforeEach } from "vitest";
import { GeminiService } from "./gemini.js";
import { globalCache } from "../../lib/ttlCache.js";
import type { AssistantPlan, AirSnapshot, HouseholdProfile, UserContext } from "../../../shared/types.js";

const mockAir: AirSnapshot = {
  location: { lat: 28.61, lng: 77.23, name: "Delhi", timezone: "Asia/Kolkata" },
  current: {
    aqi: 350,
    category: "Severe",
    indexName: "India NAQI",
    dominantPollutant: "pm25",
    pollutants: { pm25: 250, pm10: 400 },
  },
  hourly: [{ time: "2026-11-29T12:00:00Z", pm25: 250, aqi: 350 }],
  source: "fixture",
  fetchedAt: "2026-11-29T10:00:00Z",
};

const mockProfile: HouseholdProfile = {
  members: { under5: 1, age6to17: 0, adults: 2, age65plus: 0, pregnant: false },
  sensitivities: { respiratory: true, heart: false },
  commute: { mode: "car", kmOneWay: 10, daysPerWeek: 5, canWfh: true },
  cooking: { fuel: "lpg", hasExhaust: true },
  heating: { mode: "none" },
  home: { bedroomAreaM2: 15, ceilingM: 3, windowsSealable: true },
  habits: { outdoorExercise: "none", incenseOrCoils: false, indoorSmoking: false },
};

const mockPlan: AssistantPlan = {
  risk: { score: 85, band: "Severe", label: "Severe", triggers: ["PM2.5 = 250 µg/m³"] },
  alerts: [],
  bestWindows: [],
  routine: [
    {
      pillar: "P1",
      timing: "morning",
      ruleId: "commute-wfh",
      title: "Work From Home",
      description: "Severe pollution level detected; work remotely if possible.",
      priority: "high",
      effort: "low",
      costBand: "free",
      impactRef: "commute-wfh-impact",
      triggers: ["AQI > 300"],
    },
  ],
  indoorHacks: [],
  alternatives: [],
  impacts: {
    pm25ExposureReductionPct: 65,
    avoidedCo2eKgPerWeek: 12.4,
    avoidedNoxGramsPerWeek: 180,
    avoidedPmGramsPerWeek: 2.5,
    plainLanguageExplanation: "Working remotely significantly reduces outdoor toxic particulate inhalation.",
    formulas: [],
  },
  generatedAt: "2026-11-29T10:00:00Z",
};

const mockContext: UserContext = {
  air: mockAir,
  profile: mockProfile,
  now: "2026-11-29T10:00:00Z",
  timezone: "Asia/Kolkata",
};

describe("GeminiService Unit Tests", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    globalCache.clear();
  });

  it("reports isConfigured false when no API key is set", () => {
    const service = new GeminiService();
    expect(service.isConfigured).toBe(false);
  });

  it("generateNarrative returns deterministic fallback when unkeyed", async () => {
    const service = new GeminiService();
    const result = await service.generateNarrative(mockPlan, mockAir, mockProfile, "en");
    expect(result.aiUsed).toBe(false);
    expect(result.narrative.summary).toContain("Severe");
    expect(result.narrative.cards.length).toBeGreaterThan(0);
  });

  it("generateNarrative returns Hindi deterministic fallback when requested", async () => {
    const service = new GeminiService();
    const result = await service.generateNarrative(mockPlan, mockAir, mockProfile, "hi");
    expect(result.aiUsed).toBe(false);
    expect(result.narrative.cards.length).toBeGreaterThan(0);
  });

  it("streamChat streams deterministic answer for suggested questions in keyless mode", async () => {
    const service = new GeminiService();
    const chunks: string[] = [];

    await service.streamChat("q-purifier-optimal", [], mockContext, "en", (chunk) => {
      chunks.push(chunk);
    });

    const fullText = chunks.join("");
    expect(fullText).toContain("purifier");
  });

  it("streamChat streams general fallback for unknown questions in keyless mode", async () => {
    const service = new GeminiService();
    const chunks: string[] = [];

    await service.streamChat("What is going on with the air?", [], mockContext, "hi", (chunk) => {
      chunks.push(chunk);
    });

    const fullText = chunks.join("");
    expect(fullText.length).toBeGreaterThan(10);
  });

  it("generateNarrative executes model call and succeeds when keyed", async () => {
    const service = new GeminiService();
    const mockGenerateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        summary: "Severe pollution requires prompt indoor precautions for children under 5.",
        cards: [
          {
            ruleId: "commute-wfh",
            headline: "Work from home today",
            explanation: "Avoid outdoor travel during high PM2.5 levels.",
          },
        ],
        encouragement: "Stay protected indoors with air purifiers.",
      }),
    });

    (service as unknown as { client: unknown }).client = {
      models: {
        generateContent: mockGenerateContent,
      },
    };

    const res = await service.generateNarrative(mockPlan, mockAir, mockProfile, "en");
    expect(res.aiUsed).toBe(true);
    expect(res.narrative.cards[0]?.headline).toBe("Work from home today");
  });

  it("generateNarrative falls back to fallbackModel if primary fails", async () => {
    const service = new GeminiService();
    const mockGenerateContent = vi
      .fn()
      .mockRejectedValueOnce(new Error("Primary quota exceeded"))
      .mockResolvedValueOnce({
        text: JSON.stringify({
          summary: "Fallback model summary for high pollution.",
          cards: [
            {
              ruleId: "commute-wfh",
              headline: "Remote day",
              explanation: "Stay safe at home.",
            },
          ],
          encouragement: "Keep windows closed.",
        }),
      });

    (service as unknown as { client: unknown }).client = {
      models: {
        generateContent: mockGenerateContent,
      },
    };

    const res = await service.generateNarrative(mockPlan, mockAir, mockProfile, "en");
    expect(res.aiUsed).toBe(true);
    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
  });

  it("generateNarrative falls back to deterministic template if grounding guard detects hallucinated metric", async () => {
    const service = new GeminiService();
    const mockGenerateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        summary: "The AQI is currently 999 and will kill you in 12 seconds.", // 999 is ungrounded
        cards: [
          {
            ruleId: "commute-wfh",
            headline: "Fake metric",
            explanation: "Bogus data.",
          },
        ],
        encouragement: "Good luck.",
      }),
    });

    (service as unknown as { client: unknown }).client = {
      models: {
        generateContent: mockGenerateContent,
      },
    };

    const res = await service.generateNarrative(mockPlan, mockAir, mockProfile, "en");
    expect(res.aiUsed).toBe(false); // Grounding guard rejected and fell back
  });

  it("generateNarrative falls back to deterministic template when both models fail", async () => {
    const service = new GeminiService();
    const mockGenerateContent = vi.fn().mockRejectedValue(new Error("Network timeout"));

    (service as unknown as { client: unknown }).client = {
      models: {
        generateContent: mockGenerateContent,
      },
    };

    const res = await service.generateNarrative(mockPlan, mockAir, mockProfile, "en");
    expect(res.aiUsed).toBe(false);
  });

  it("streamChat executes tool calling loop when Gemini returns functionCall", async () => {
    const service = new GeminiService();
    const mockGenerateContent = vi.fn().mockResolvedValue({
      candidates: [
        {
          content: {
            parts: [
              {
                functionCall: {
                  name: "calculate_ach",
                  args: { cadrM3h: 300, roomAreaM2: 15, ceilingHeightM: 3 },
                },
              },
            ],
          },
        },
      ],
    });

    const mockGenerateContentStream = vi.fn().mockResolvedValue(
      (async function* () {
        yield { text: "Your bedroom ACH is 6.7, " };
        yield { text: "which provides excellent air filtration." };
      })()
    );

    (service as unknown as { client: unknown }).client = {
      models: {
        generateContent: mockGenerateContent,
        generateContentStream: mockGenerateContentStream,
      },
    };

    const chunks: string[] = [];
    await service.streamChat("Can you check my purifier ACH?", [], mockContext, "en", (chunk) => {
      chunks.push(chunk);
    });

    expect(chunks.join("")).toBe("Your bedroom ACH is 6.7, which provides excellent air filtration.");
    expect(mockGenerateContent).toHaveBeenCalled();
    expect(mockGenerateContentStream).toHaveBeenCalled();
  });

  it("streamChat delivers direct text response when no tools called", async () => {
    const service = new GeminiService();
    const mockGenerateContent = vi.fn().mockResolvedValue({
      candidates: [],
      text: "Wear an N95 respirator whenever you need to step outside in severe air.",
    });

    (service as unknown as { client: unknown }).client = {
      models: {
        generateContent: mockGenerateContent,
      },
    };

    const chunks: string[] = [];
    await service.streamChat("Should I wear a mask today?", [], mockContext, "en", (chunk) => {
      chunks.push(chunk);
    });

    expect(chunks.join("")).toContain("N95 respirator");
  });

  it("streamChat catches error and provides fallback response", async () => {
    const service = new GeminiService();
    const mockGenerateContent = vi.fn().mockRejectedValue(new Error("API rate limit"));

    (service as unknown as { client: unknown }).client = {
      models: {
        generateContent: mockGenerateContent,
      },
    };

    const chunks: string[] = [];
    await service.streamChat("How do I stay safe?", [], mockContext, "en", (chunk) => {
      chunks.push(chunk);
    });

    expect(chunks.length).toBeGreaterThan(0);
  });
});
