import { describe, it, expect } from "vitest";
import {
  calculateSteadyStateIndoorConcentration,
  calculateIndoorExposureReductionPct,
  calculateDailyInhaledDose,
} from "./impact/exposure.js";
import {
  calculateCommuteSavings,
  simulateImpactWhatIf,
} from "./impact/emissions.js";
import { IMPACT_FACTORS } from "./impact/factors.js";
import type { AirSnapshot, HouseholdProfile } from "./types.js";

describe("Impact & Scientific Exposure Physics", () => {
  describe("Steady-State Indoor Mass Balance", () => {
    it("computes baseline infiltration without filtration: C_in = (P * a * C_out) / (a + k)", () => {
      const cIn = calculateSteadyStateIndoorConcentration({
        cOut: 200,
        cadrM3h: 0,
        roomVolumeM3: 45, // 15m2 * 3m
        windowsOpen: false,
      });

      expect(cIn).toBeCloseTo(114.3, 1);
    });

    it("handles open windows condition with higher air exchange", () => {
      const cInOpen = calculateSteadyStateIndoorConcentration({
        cOut: 200,
        cadrM3h: 0,
        roomVolumeM3: 45,
        windowsOpen: true,
      });
      // P = 1.0, a = 2.5, k = 0.2 -> (1.0 * 2.5 * 200) / (2.5 + 0.2) = 500 / 2.7 ≈ 185.2 µg/m³
      expect(cInOpen).toBeGreaterThan(150);
      expect(cInOpen).toBeCloseTo(185.2, 1);
    });

    it("handles zero or negative inputs safely", () => {
      expect(
        calculateSteadyStateIndoorConcentration({ cOut: 0, roomVolumeM3: 45 })
      ).toBe(0);
      expect(
        calculateSteadyStateIndoorConcentration({ cOut: 100, roomVolumeM3: 0 })
      ).toBe(0);
      expect(calculateIndoorExposureReductionPct(0, 200, 45)).toBe(0);
      expect(calculateIndoorExposureReductionPct(100, 0, 45)).toBe(0);
    });

    it("computes steady-state reduction with active CADR filtration", () => {
      const cInPurified = calculateSteadyStateIndoorConcentration({
        cOut: 200,
        cadrM3h: 250,
        roomVolumeM3: 45,
        windowsOpen: false,
      });

      expect(cInPurified).toBeLessThan(15);
      expect(cInPurified).toBeCloseTo(12.8, 1);
    });

    it("evaluates exposure reduction percentage correctly", () => {
      const reductionPct = calculateIndoorExposureReductionPct(200, 250, 45);
      expect(reductionPct).toBeGreaterThan(85);
      expect(reductionPct).toBeLessThan(95);
    });

    it("calculates multi-compartment daily inhaled dose proxy across commute modes", () => {
      const twoWheelerDose = calculateDailyInhaledDose(200, 250, 45, "two-wheeler", 10);
      expect(twoWheelerDose.unmitigatedDoseUg).toBeGreaterThan(twoWheelerDose.mitigatedDoseUg);
      expect(twoWheelerDose.reductionPct).toBeGreaterThan(50);

      const carDose = calculateDailyInhaledDose(200, 250, 45, "car", 10);
      expect(carDose.unmitigatedDoseUg).toBeDefined();

      const metroDose = calculateDailyInhaledDose(200, 250, 45, "metro", 10);
      expect(metroDose.unmitigatedDoseUg).toBeDefined();

      const wfhDose = calculateDailyInhaledDose(200, 0, 45, "wfh", 0);
      expect(wfhDose.reductionPct).toBeGreaterThanOrEqual(0);
    });
  });

  describe("Transport & Fuel Emissions Math", () => {
    it("handles zero commute distance or days", () => {
      const zero = calculateCommuteSavings("car", "metro", 0, 0);
      expect(zero.avoidedCo2eKgPerWeek).toBe(0);
    });

    it("calculates savings for bus, walk, and wfh commute shifts", () => {
      const toBus = calculateCommuteSavings("car", "bus", 10, 5);
      expect(toBus.avoidedCo2eKgPerWeek).toBeGreaterThan(0);

      const toWfh = calculateCommuteSavings("two-wheeler", "wfh", 10, 5);
      expect(toWfh.avoidedCo2eKgPerWeek).toBeGreaterThan(0);
    });

    it("calculates weekly emissions savings for Car to Metro shift", () => {
      const savings = calculateCommuteSavings("car", "metro", 10, 5);

      expect(savings.avoidedCo2eKgPerWeek).toBeCloseTo(14.8, 1);
      expect(savings.avoidedNoxGramsPerWeek).toBeGreaterThan(0);
      expect(savings.equivalentDrivingKm).toBeGreaterThan(80);
    });

    it("recalculates instantly via simulateImpactWhatIf without network calls", () => {
      const mockAir: AirSnapshot = {
        location: { lat: 28.61, lng: 77.23, name: "Delhi", timezone: "Asia/Kolkata" },
        current: {
          aqi: 320,
          category: "Very Poor",
          indexName: "India NAQI",
          dominantPollutant: "pm25",
          pollutants: { pm25: 180, pm10: 290 },
        },
        hourly: [{ time: "2026-11-29T10:00:00Z", pm25: 180, aqi: 320 }],
        source: "fixture",
        fetchedAt: "2026-11-29T08:00:00.000Z",
      };

      const mockProfile: HouseholdProfile = {
        members: { under5: 0, age6to17: 0, adults: 2, age65plus: 0, pregnant: false },
        sensitivities: { respiratory: false, heart: false },
        commute: { mode: "car", kmOneWay: 12, daysPerWeek: 5, canWfh: true },
        cooking: { fuel: "lpg", hasExhaust: true },
        heating: { mode: "coal-or-wood" },
        home: { purifier: { cadrM3h: 220 }, bedroomAreaM2: 16, ceilingM: 3, windowsSealable: true },
        habits: { outdoorExercise: "none", incenseOrCoils: false, indoorSmoking: false },
      };

      const impact = simulateImpactWhatIf(mockProfile, mockAir, {
        metroDaysPerWeek: 4,
        purifierHoursPerDay: 10,
        heatingFuelSwap: true,
      });

      expect(impact.pm25ExposureReductionPct).toBeGreaterThan(40);
      expect(impact.avoidedCo2eKgPerWeek).toBeGreaterThan(20);
      expect(impact.formulas.length).toBeGreaterThanOrEqual(3);
      expect(impact.plainLanguageExplanation).toContain("CO₂e");
    });

    it("verifies scientific factors metadata contains sources and years", () => {
      expect(IMPACT_FACTORS.co2ePerKmCarPetrol?.source).toBeDefined();
      expect(IMPACT_FACTORS.co2ePerKmCarPetrol?.year).toBeGreaterThanOrEqual(2020);
      expect(IMPACT_FACTORS.mosquitoCoilPm25Equivalence?.value).toBe(85);
    });
  });
});
