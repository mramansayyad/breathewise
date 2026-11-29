import { describe, it, expect } from "vitest";
import {
  calculatePersonalRisk,
  findBestOutdoorWindows,
  generateSafetyAlerts,
  generateDailyRoutine,
  generateIndoorHacks,
  generateSustainableAlternatives,
  generateAssistantPlan,
  getLocalHourInTimezone,
} from "./engine/index.js";
import type { AirSnapshot, HouseholdProfile, UserContext } from "./types.js";

function createMockAir(overrides?: Partial<AirSnapshot>): AirSnapshot {
  return {
    location: {
      lat: 28.61,
      lng: 77.23,
      name: "Delhi",
      timezone: "Asia/Kolkata",
    },
    current: {
      aqi: 350,
      category: "Very Poor",
      indexName: "India NAQI",
      dominantPollutant: "pm25",
      pollutants: {
        pm25: 220,
        pm10: 340,
        no2: 60,
      },
    },
    hourly: [
      { time: "2026-11-29T06:00:00+05:30", pm25: 310, aqi: 410 },
      { time: "2026-11-29T07:00:00+05:30", pm25: 320, aqi: 420 },
      { time: "2026-11-29T08:00:00+05:30", pm25: 300, aqi: 400 },
      { time: "2026-11-29T09:00:00+05:30", pm25: 260, aqi: 360 },
      { time: "2026-11-29T10:00:00+05:30", pm25: 220, aqi: 320 },
      { time: "2026-11-29T11:00:00+05:30", pm25: 190, aqi: 290 },
      { time: "2026-11-29T12:00:00+05:30", pm25: 170, aqi: 270 },
      { time: "2026-11-29T13:00:00+05:30", pm25: 140, aqi: 240 },
      { time: "2026-11-29T14:00:00+05:30", pm25: 130, aqi: 230 },
      { time: "2026-11-29T15:00:00+05:30", pm25: 135, aqi: 235 },
      { time: "2026-11-29T16:00:00+05:30", pm25: 160, aqi: 260 },
      { time: "2026-11-29T17:00:00+05:30", pm25: 200, aqi: 300 },
      { time: "2026-11-29T18:00:00+05:30", pm25: 240, aqi: 340 },
      { time: "2026-11-29T19:00:00+05:30", pm25: 280, aqi: 380 },
      { time: "2026-11-29T20:00:00+05:30", pm25: 300, aqi: 400 },
      { time: "2026-11-29T21:00:00+05:30", pm25: 310, aqi: 410 },
    ],
    source: "fixture",
    fetchedAt: "2026-11-29T08:00:00.000Z",
    ...overrides,
  };
}

function createMockProfile(overrides?: Partial<HouseholdProfile>): HouseholdProfile {
  return {
    members: {
      under5: 0,
      age6to17: 0,
      adults: 2,
      age65plus: 0,
      pregnant: false,
    },
    sensitivities: {
      respiratory: false,
      heart: false,
    },
    commute: {
      mode: "two-wheeler",
      kmOneWay: 8,
      daysPerWeek: 5,
      canWfh: false,
    },
    cooking: {
      fuel: "lpg",
      hasExhaust: true,
    },
    heating: {
      mode: "none",
    },
    home: {
      purifier: { cadrM3h: 250 },
      bedroomAreaM2: 15,
      ceilingM: 3,
      windowsSealable: true,
    },
    habits: {
      outdoorExercise: "none",
      incenseOrCoils: false,
      indoorSmoking: false,
    },
    ...overrides,
  };
}

describe("Decision Engine Modules", () => {
  describe("Personal Risk Calculator", () => {
    it("computes baseline risk correctly for Good vs Severe days", () => {
      const goodAir = createMockAir({
        current: {
          aqi: 25,
          category: "Good",
          indexName: "India NAQI",
          dominantPollutant: "pm25",
          pollutants: { pm25: 15, pm10: 25 },
        },
      });
      const profile = createMockProfile({
        commute: { mode: "wfh", kmOneWay: 0, daysPerWeek: 0, canWfh: true },
      });

      const goodRisk = calculatePersonalRisk(goodAir, profile);
      expect(goodRisk.score).toBeLessThan(30);
      expect(goodRisk.label).toBe("Low");

      const severeAir = createMockAir({
        current: {
          aqi: 450,
          category: "Severe",
          indexName: "India NAQI",
          dominantPollutant: "pm25",
          pollutants: { pm25: 320, pm10: 480 },
        },
      });
      const severeRisk = calculatePersonalRisk(severeAir, profile);
      expect(severeRisk.score).toBeGreaterThanOrEqual(85);
      expect(severeRisk.label).toBe("Severe");
    });

    it("evaluates intermediate categories: Satisfactory, Moderate, Poor", () => {
      const p = createMockProfile();

      const satAir = createMockAir({
        current: {
          aqi: 80,
          category: "Satisfactory",
          indexName: "NAQI",
          dominantPollutant: "pm25",
          pollutants: { pm25: 45, pm10: 70 },
        },
      });
      expect(
        calculatePersonalRisk(satAir, p).triggers.some((t) => t.includes("Satisfactory"))
      ).toBe(true);

      const modAir = createMockAir({
        current: {
          aqi: 150,
          category: "Moderate",
          indexName: "NAQI",
          dominantPollutant: "pm25",
          pollutants: { pm25: 75, pm10: 120 },
        },
      });
      expect(calculatePersonalRisk(modAir, p).triggers.some((t) => t.includes("Moderate"))).toBe(
        true
      );

      const poorAir = createMockAir({
        current: {
          aqi: 250,
          category: "Poor",
          indexName: "NAQI",
          dominantPollutant: "pm25",
          pollutants: { pm25: 110, pm10: 170 },
        },
      });
      expect(calculatePersonalRisk(poorAir, p).triggers.some((t) => t.includes("Poor"))).toBe(true);

      const veryPoorAir = createMockAir({
        current: {
          aqi: 350,
          category: "Very Poor",
          indexName: "NAQI",
          dominantPollutant: "pm25",
          pollutants: { pm25: 180, pm10: 250 },
        },
      });
      expect(
        calculatePersonalRisk(veryPoorAir, p).triggers.some((t) => t.includes("Very Poor"))
      ).toBe(true);
    });

    it("evaluates walk, cycle, and cardiovascular sensitivity risk factors", () => {
      const air = createMockAir();
      const activeCommuter = createMockProfile({
        sensitivities: { respiratory: false, heart: true },
        commute: { mode: "cycle", kmOneWay: 5, daysPerWeek: 5, canWfh: false },
        habits: { outdoorExercise: "morning", incenseOrCoils: false, indoorSmoking: false },
      });
      const risk = calculatePersonalRisk(air, activeCommuter);
      expect(risk.triggers.some((t) => t.includes("cardiovascular"))).toBe(true);
      expect(risk.triggers.some((t) => t.includes("cycle"))).toBe(true);
    });

    it("elevates score when vulnerable members (under-5, senior, respiratory) are present", () => {
      const air = createMockAir();
      const baseProfile = createMockProfile({
        commute: { mode: "metro", kmOneWay: 5, daysPerWeek: 5, canWfh: false },
      });
      const baseRisk = calculatePersonalRisk(air, baseProfile);

      const vulnerableProfile = createMockProfile({
        members: { under5: 1, age6to17: 0, adults: 2, age65plus: 1, pregnant: true },
        sensitivities: { respiratory: true, heart: false },
        commute: { mode: "metro", kmOneWay: 5, daysPerWeek: 5, canWfh: false },
      });
      const vulnerableRisk = calculatePersonalRisk(air, vulnerableProfile);

      expect(vulnerableRisk.score).toBeGreaterThan(baseRisk.score);
      expect(vulnerableRisk.triggers.some((t) => t.includes("Child under 5"))).toBe(true);
      expect(vulnerableRisk.triggers.some((t) => t.includes("Elderly resident"))).toBe(true);
      expect(vulnerableRisk.triggers.some((t) => t.includes("respiratory sensitivity"))).toBe(true);
    });

    it("factors in commute exposure mode (two-wheeler vs wfh)", () => {
      const air = createMockAir();
      const twoWheelerProfile = createMockProfile({
        commute: { mode: "two-wheeler", kmOneWay: 12, daysPerWeek: 5, canWfh: false },
      });
      const wfhProfile = createMockProfile({
        commute: { mode: "wfh", kmOneWay: 0, daysPerWeek: 0, canWfh: true },
      });

      const twoWheelerRisk = calculatePersonalRisk(air, twoWheelerProfile);
      const wfhRisk = calculatePersonalRisk(air, wfhProfile);

      expect(twoWheelerRisk.score).toBeGreaterThan(wfhRisk.score);
      expect(twoWheelerRisk.triggers.some((t) => t.includes("Two-wheeler"))).toBe(true);
    });
  });

  describe("Cleanest Outdoor Window Picker", () => {
    it("extracts timezone-aware local hour correctly for IST (+05:30) and NYC (DST/EST)", () => {
      const isoUtc = "2026-11-29T06:00:00.000Z";
      expect(getLocalHourInTimezone(isoUtc, "Asia/Kolkata")).toBe(11);
      expect(getLocalHourInTimezone(isoUtc, "America/New_York")).toBe(1);
      expect(getLocalHourInTimezone(isoUtc, "Invalid/Timezone")).toBeDefined();
    });

    it("handles empty hourly data gracefully", () => {
      const emptyAir = createMockAir({ hourly: [] });
      expect(findBestOutdoorWindows(emptyAir, "UTC")).toEqual([]);
    });

    it("handles non-contiguous daytime points by falling back to best single hour", () => {
      const nonContiguousAir = createMockAir({
        hourly: [
          { time: "2026-11-29T07:00:00Z", pm25: 80, aqi: 110 },
          { time: "2026-11-29T11:00:00Z", pm25: 35, aqi: 50 }, // 4h jump
          { time: "2026-11-29T16:00:00Z", pm25: 90, aqi: 130 }, // 5h jump
        ],
      });
      const windows = findBestOutdoorWindows(nonContiguousAir, "UTC");
      expect(windows.length).toBe(1);
      expect(windows[0]?.durationMin).toBe(60);
      expect(windows[0]?.avgPm25).toBe(35);
    });

    it("identifies afternoon cleanest window when morning exhibits winter inversion smog", () => {
      const air = createMockAir({
        hourly: [
          { time: "2026-11-29T06:00:00+05:30", pm25: 310, aqi: 410 },
          { time: "2026-11-29T07:00:00+05:30", pm25: 320, aqi: 420 },
          { time: "2026-11-29T08:00:00+05:30", pm25: 300, aqi: 400 },
          { time: "2026-11-29T09:00:00+05:30", pm25: 260, aqi: 360 },
          { time: "2026-11-29T10:00:00+05:30", pm25: 220, aqi: 320 },
          { time: "2026-11-29T11:00:00+05:30", pm25: 150, aqi: 240 },
          { time: "2026-11-29T12:00:00+05:30", pm25: 90, aqi: 150 },
          { time: "2026-11-29T13:00:00+05:30", pm25: 75, aqi: 120 },
          { time: "2026-11-29T14:00:00+05:30", pm25: 70, aqi: 110 },
          { time: "2026-11-29T15:00:00+05:30", pm25: 72, aqi: 115 },
          { time: "2026-11-29T16:00:00+05:30", pm25: 95, aqi: 160 },
          { time: "2026-11-29T17:00:00+05:30", pm25: 140, aqi: 230 },
          { time: "2026-11-29T18:00:00+05:30", pm25: 200, aqi: 300 },
          { time: "2026-11-29T19:00:00+05:30", pm25: 250, aqi: 350 },
          { time: "2026-11-29T20:00:00+05:30", pm25: 290, aqi: 390 },
          { time: "2026-11-29T21:00:00+05:30", pm25: 310, aqi: 410 },
        ],
      });
      const windows = findBestOutdoorWindows(air, "Asia/Kolkata");

      expect(windows.length).toBeGreaterThan(0);
      const best = windows[0];
      expect(best?.durationMin).toBeGreaterThanOrEqual(60);
      expect(best?.avgPm25).toBeLessThan(100);
      expect(best?.isClean).toBe(true);
      expect(best?.recommendation).toContain("afternoon");
    });

    it("evaluates early morning optimal window when daylight permits", () => {
      const morningCleanAir = createMockAir({
        hourly: [
          { time: "2026-11-29T06:00:00Z", pm25: 25, aqi: 40 },
          { time: "2026-11-29T07:00:00Z", pm25: 30, aqi: 45 },
          { time: "2026-11-29T08:00:00Z", pm25: 35, aqi: 50 },
          { time: "2026-11-29T12:00:00Z", pm25: 80, aqi: 110 },
        ],
      });
      const windows = findBestOutdoorWindows(morningCleanAir, "UTC");
      expect(windows[0]?.recommendation).toContain("Optimal outdoor window");
    });

    it("flags when all daytime windows are Severe and advises staying indoors", () => {
      const allSevereHourly = Array.from({ length: 24 }).map((_, i) => ({
        time: new Date(Date.UTC(2026, 10, 29, i, 0, 0)).toISOString(),
        pm25: 350 + i * 5,
        aqi: 450,
      }));
      const severeAir = createMockAir({ hourly: allSevereHourly });

      const windows = findBestOutdoorWindows(severeAir, "UTC");
      expect(windows.length).toBeGreaterThan(0);
      expect(windows[0]?.isClean).toBe(false);
      expect(windows[0]?.recommendation).toContain("indoors");
    });
  });

  describe("Safety Alerts (Rule 5)", () => {
    it("ALWAYS fires non-dismissible critical CO warning for coal/wood/kerosene heating", () => {
      const air = createMockAir();
      const coalProfile = createMockProfile({
        heating: { mode: "coal-or-wood" },
      });

      const alerts = generateSafetyAlerts(air, coalProfile);
      const coAlert = alerts.find((a) => a.id === "alert-co-hazard");

      expect(coAlert).toBeDefined();
      expect(coAlert?.severity).toBe("critical");
      expect(coAlert?.dismissible).toBe(false);
      expect(coAlert?.message).toContain("Carbon Monoxide");
    });

    it("fires respiratory watch alert on Poor/Severe days for sensitive users", () => {
      const air = createMockAir();
      const sensitiveProfile = createMockProfile({
        sensitivities: { respiratory: true, heart: false },
      });

      const alerts = generateSafetyAlerts(air, sensitiveProfile);
      const healthAlert = alerts.find((a) => a.id === "alert-health-watch");

      expect(healthAlert).toBeDefined();
      expect(healthAlert?.message).toContain("shortness of breath");
      expect(healthAlert?.actionNeeded).toContain("urgent medical care");

      // Cardiac sensitivity only branch
      const cardiacProfile = createMockProfile({
        sensitivities: { respiratory: false, heart: true },
      });
      const cardiacAlerts = generateSafetyAlerts(air, cardiacProfile);
      expect(cardiacAlerts.some((a) => a.title.includes("cardiovascular condition"))).toBe(true);

      // Clean day branch (no alert fired)
      const cleanAir = createMockAir({
        current: {
          aqi: 20,
          category: "Good",
          indexName: "NAQI",
          dominantPollutant: "pm25",
          pollutants: { pm25: 10, pm10: 20 },
        },
      });
      const cleanAlerts = generateSafetyAlerts(cleanAir, sensitiveProfile);
      expect(cleanAlerts.some((a) => a.id === "alert-health-watch")).toBe(false);
    });
  });

  describe("Indoor Hacks & Routine Generation", () => {
    it("calculates purifier ACH correctly and recommends bedroom clean room", () => {
      const air = createMockAir();
      const profile = createMockProfile({
        home: { purifier: { cadrM3h: 250 }, bedroomAreaM2: 15, ceilingM: 3, windowsSealable: true },
      });

      const hacks = generateIndoorHacks(air, profile);
      const purifierHack = hacks.find((h) => h.ruleId === "indoor-purifier-optimal");
      expect(purifierHack).toBeDefined();
      expect(purifierHack?.title).toContain("Clean Room");
    });

    it("handles undersized purifier with ACH < 4.0 and unsealable windows", () => {
      const air = createMockAir();
      // Room = 30m2 * 3m = 90m3. CADR = 150. ACH = 150/90 = 1.7 ACH
      const profile = createMockProfile({
        home: {
          purifier: { cadrM3h: 150 },
          bedroomAreaM2: 30,
          ceilingM: 3,
          windowsSealable: false,
        },
      });

      const hacks = generateIndoorHacks(air, profile);
      const undersized = hacks.find((h) => h.ruleId === "indoor-purifier-undersized");
      expect(undersized).toBeDefined();
      expect(undersized?.title).toContain("Boost Air Changes");
      expect(hacks.some((h) => h.triggers.some((t) => t.includes("High infiltration risk")))).toBe(
        true
      );
    });

    it("triggers incense and coil elimination hack when habits indicate usage", () => {
      const air = createMockAir();
      const incenseProfile = createMockProfile({
        habits: { outdoorExercise: "none", incenseOrCoils: true, indoorSmoking: false },
      });
      const hacks = generateIndoorHacks(air, incenseProfile);
      const incenseHack = hacks.find((h) => h.ruleId === "indoor-skip-incense-coils");
      expect(incenseHack).toBeDefined();
      expect(incenseHack?.priority).toBe("critical");
    });

    it("recommends DIY Corsi-Rosenthal box fan when no purifier is present", () => {
      const air = createMockAir();
      const profile = createMockProfile({
        home: { bedroomAreaM2: 15, ceilingM: 3, windowsSealable: true },
      });

      const hacks = generateIndoorHacks(air, profile);
      const diyHack = hacks.find((h) => h.ruleId === "indoor-diy-box-fan");
      expect(diyHack).toBeDefined();
      expect(diyHack?.description).toContain("Corsi-Rosenthal");
    });

    it("advises N95 for adults and indoor shielding for young children", () => {
      const air = createMockAir();
      const profileWithToddler = createMockProfile({
        members: { under5: 1, age6to17: 0, adults: 2, age65plus: 0, pregnant: false },
      });

      const routine = generateDailyRoutine(air, profileWithToddler);
      const maskItem = routine.find((r) => r.ruleId === "routine-n95-masking-family");
      expect(maskItem).toBeDefined();
      expect(maskItem?.description).toContain(
        "respirators are not medically certified for toddlers"
      );
    });

    it("advises standard N95 masking when only adults are in the household", () => {
      const air = createMockAir();
      const adultsOnly = createMockProfile({
        members: { under5: 0, age6to17: 0, adults: 2, age65plus: 0, pregnant: false },
      });
      const routine = generateDailyRoutine(air, adultsOnly);
      const maskItem = routine.find((r) => r.ruleId === "routine-n95-masking-adults");
      expect(maskItem).toBeDefined();
    });

    it("recommends shifting morning exercise due to winter temperature inversion", () => {
      const air = createMockAir();
      const runnerProfile = createMockProfile({
        habits: { outdoorExercise: "morning", incenseOrCoils: false, indoorSmoking: false },
      });

      const routine = generateDailyRoutine(air, runnerProfile);
      const exerciseItem = routine.find((r) => r.ruleId === "routine-shift-exercise");
      expect(exerciseItem).toBeDefined();
      expect(exerciseItem?.description).toContain("inversion");
    });

    it("evaluates purge ventilation recommendation on moderate vs severe days", () => {
      const severeAir = createMockAir({
        current: {
          aqi: 450,
          category: "Severe",
          indexName: "NAQI",
          dominantPollutant: "pm25",
          pollutants: { pm25: 350, pm10: 450 },
        },
      });
      const profile = createMockProfile();
      const severeRoutine = generateDailyRoutine(severeAir, profile);
      expect(severeRoutine.some((r) => r.ruleId === "routine-ventilation-severe")).toBe(true);

      const modAir = createMockAir({
        current: {
          aqi: 120,
          category: "Moderate",
          indexName: "NAQI",
          dominantPollutant: "pm25",
          pollutants: { pm25: 80, pm10: 120 },
        },
      });
      const modRoutine = generateDailyRoutine(modAir, profile);
      expect(modRoutine.some((r) => r.ruleId === "routine-ventilation-clean-window")).toBe(true);
    });
  });

  describe("Sustainable Alternatives (Rule 8, 9, 10)", () => {
    it("handles car commute with WFH option on Severe smog days", () => {
      const severeAir = createMockAir({
        current: {
          aqi: 450,
          category: "Severe",
          indexName: "NAQI",
          dominantPollutant: "pm25",
          pollutants: { pm25: 300, pm10: 450 },
        },
      });
      const carWfhProfile = createMockProfile({
        commute: { mode: "car", kmOneWay: 15, daysPerWeek: 5, canWfh: true },
      });

      const alts = generateSustainableAlternatives(severeAir, carWfhProfile);
      expect(alts.some((a) => a.ruleId === "alt-commute-wfh")).toBe(true);
    });

    it("handles car commute without WFH by recommending metro transit and cabin recirculation", () => {
      const air = createMockAir();
      const carProfile = createMockProfile({
        commute: { mode: "car", kmOneWay: 10, daysPerWeek: 5, canWfh: false },
      });

      const alts = generateSustainableAlternatives(air, carProfile);
      expect(alts.some((a) => a.ruleId === "alt-commute-metro")).toBe(true);
      expect(alts.some((a) => a.ruleId === "alt-car-recirculation")).toBe(true);
    });

    it("recommends clean cooking transition when biomass or kerosene is used", () => {
      const air = createMockAir();
      const biomassProfile = createMockProfile({
        cooking: { fuel: "biomass", hasExhaust: false },
      });

      const alts = generateSustainableAlternatives(air, biomassProfile);
      expect(alts.some((a) => a.ruleId === "alt-clean-cooking")).toBe(true);
    });
  });

  describe("Master Plan Generation", () => {
    it("generates a complete AssistantPlan with all 5 pillars represented", () => {
      const air = createMockAir();
      const profile = createMockProfile();
      const context: UserContext = {
        air,
        profile,
        now: "2026-11-29T10:00:00Z",
        timezone: "Asia/Kolkata",
      };

      const plan = generateAssistantPlan(context);

      expect(plan.risk).toBeDefined();
      expect(plan.bestWindows.length).toBeGreaterThan(0);
      expect(plan.routine.length).toBeGreaterThan(0);
      expect(plan.indoorHacks.length).toBeGreaterThan(0);
      expect(plan.alternatives.length).toBeGreaterThan(0);
      expect(plan.impacts).toBeDefined();
      expect(plan.impacts.pm25ExposureReductionPct).toBeGreaterThan(0);
    });
  });
});
