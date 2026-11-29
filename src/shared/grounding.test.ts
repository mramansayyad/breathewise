import { describe, it, expect } from "vitest";
import {
  verifyGrounding,
  extractNumbersFromText,
  generateDeterministicNarrative,
} from "./grounding.js";
import { generateAssistantPlan } from "./engine/index.js";
import type { AirSnapshot, HouseholdProfile, UserContext } from "./types.js";

describe("Grounding Guard & Anti-Hallucination Verification", () => {
  const mockAir: AirSnapshot = {
    location: { lat: 28.61, lng: 77.23, name: "Delhi", timezone: "Asia/Kolkata" },
    current: {
      aqi: 382,
      category: "Severe",
      indexName: "India NAQI",
      dominantPollutant: "pm25",
      pollutants: { pm25: 286.4, pm10: 412.0 },
    },
    hourly: [
      { time: "2026-11-29T12:00:00+05:30", pm25: 180, aqi: 270 },
      { time: "2026-11-29T13:00:00+05:30", pm25: 175, aqi: 265 },
    ],
    source: "fixture",
    fetchedAt: "2026-11-29T08:00:00.000Z",
  };

  const mockProfile: HouseholdProfile = {
    members: { under5: 1, age6to17: 0, adults: 2, age65plus: 0, pregnant: false },
    sensitivities: { respiratory: true, heart: false },
    commute: { mode: "two-wheeler", kmOneWay: 8, daysPerWeek: 5, canWfh: false },
    cooking: { fuel: "lpg", hasExhaust: true },
    heating: { mode: "none" },
    home: { purifier: { cadrM3h: 250 }, bedroomAreaM2: 15, ceilingM: 3, windowsSealable: true },
    habits: { outdoorExercise: "morning", incenseOrCoils: false, indoorSmoking: false },
  };

  const context: UserContext = {
    air: mockAir,
    profile: mockProfile,
    now: "2026-11-29T10:00:00Z",
    timezone: "Asia/Kolkata",
  };

  const plan = generateAssistantPlan(context);

  it("extracts numbers accurately from complex text strings", () => {
    const text =
      "With PM2.5 at 286.4 ug/m3 and AQI of 382, wearing an N95 reduces exposure by ~88% in 15 mins.";
    const nums = extractNumbersFromText(text);
    expect(nums).toEqual([286.4, 382, 88, 15]);
  });

  it("approves well-grounded AI narrative citing real plan numbers", () => {
    // 285 is within 2 units of 286.4
    const groundedText = `Today's AQI is 382 and PM2.5 is approximately 285. Running your purifier reduces bedroom exposure by ~${plan.impacts.pm25ExposureReductionPct}%.`;
    const check = verifyGrounding(groundedText, plan, mockAir, mockProfile);
    expect(check.grounded).toBe(true);
    expect(check.unmatchedClaims.length).toBe(0);
  });

  it("rejects hallucinated quantitative claims not present in the plan", () => {
    const hallucinatedText =
      "Today's AQI is 382, but your risk is 999 and your purifier cleans 9482 m3/h of ozone!";
    const check = verifyGrounding(hallucinatedText, plan, mockAir, mockProfile);
    expect(check.grounded).toBe(false);
    expect(check.unmatchedClaims.length).toBeGreaterThan(0);
    expect(check.unmatchedClaims.some((c) => c.includes("999") || c.includes("9482"))).toBe(true);
  });

  it("generates deterministic fallback narratives in English and Hindi", () => {
    const enNarrative = generateDeterministicNarrative(plan, mockAir, mockProfile, "en");
    expect(enNarrative.summary).toContain("382");
    expect(enNarrative.cards.length).toBeGreaterThan(0);

    const hiNarrative = generateDeterministicNarrative(plan, mockAir, mockProfile, "hi");
    expect(hiNarrative.summary).toContain("वायु गुणवत्ता");
    expect(hiNarrative.encouragement).toContain("सुरक्षित");
  });
});
