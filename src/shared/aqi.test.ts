import { describe, it, expect } from "vitest";
import {
  calculateAqiFromConcentration,
  computeAqi,
  isIndiaCoordinates,
  CPCB_PM25_BREAKPOINTS,
  EPA_2024_PM25_BREAKPOINTS,
} from "./aqi/breakpoints.js";
import { getAqiBandConfig } from "./aqi/bands.js";

describe("AQI Breakpoints & Calculations", () => {
  describe("CPCB India NAQI Breakpoints", () => {
    it("evaluates boundary values and +/- 1 for Good category (0 - 30 µg/m³)", () => {
      expect(calculateAqiFromConcentration(0, CPCB_PM25_BREAKPOINTS)).toEqual({
        aqi: 0,
        category: "Good",
      });
      expect(calculateAqiFromConcentration(15, CPCB_PM25_BREAKPOINTS)).toEqual({
        aqi: 25,
        category: "Good",
      });
      expect(calculateAqiFromConcentration(30, CPCB_PM25_BREAKPOINTS)).toEqual({
        aqi: 50,
        category: "Good",
      });
    });

    it("evaluates boundary values and +/- 1 for Satisfactory category (31 - 60 µg/m³)", () => {
      expect(calculateAqiFromConcentration(31, CPCB_PM25_BREAKPOINTS)).toEqual({
        aqi: 52,
        category: "Satisfactory",
      });
      expect(calculateAqiFromConcentration(60, CPCB_PM25_BREAKPOINTS)).toEqual({
        aqi: 100,
        category: "Satisfactory",
      });
    });

    it("evaluates boundary values and +/- 1 for Moderate category (61 - 90 µg/m³)", () => {
      expect(calculateAqiFromConcentration(61, CPCB_PM25_BREAKPOINTS)).toEqual({
        aqi: 104,
        category: "Moderate",
      });
      expect(calculateAqiFromConcentration(90, CPCB_PM25_BREAKPOINTS)).toEqual({
        aqi: 200,
        category: "Moderate",
      });
    });

    it("evaluates boundary values and +/- 1 for Poor category (91 - 120 µg/m³)", () => {
      expect(calculateAqiFromConcentration(91, CPCB_PM25_BREAKPOINTS)).toEqual({
        aqi: 204,
        category: "Poor",
      });
      expect(calculateAqiFromConcentration(120, CPCB_PM25_BREAKPOINTS)).toEqual({
        aqi: 300,
        category: "Poor",
      });
    });

    it("evaluates boundary values and +/- 1 for Very Poor category (121 - 250 µg/m³)", () => {
      expect(calculateAqiFromConcentration(121, CPCB_PM25_BREAKPOINTS)).toEqual({
        aqi: 302,
        category: "Very Poor",
      });
      expect(calculateAqiFromConcentration(250, CPCB_PM25_BREAKPOINTS)).toEqual({
        aqi: 400,
        category: "Very Poor",
      });
    });

    it("evaluates Severe category (>250 µg/m³)", () => {
      expect(calculateAqiFromConcentration(251, CPCB_PM25_BREAKPOINTS)).toEqual({
        aqi: 401,
        category: "Severe",
      });
      expect(calculateAqiFromConcentration(350, CPCB_PM25_BREAKPOINTS)).toEqual({
        aqi: 441,
        category: "Severe",
      });
      expect(calculateAqiFromConcentration(500, CPCB_PM25_BREAKPOINTS)).toEqual({
        aqi: 500,
        category: "Severe",
      });
      // Off scale extreme
      expect(calculateAqiFromConcentration(650, CPCB_PM25_BREAKPOINTS).category).toBe("Severe");
    });

    it("handles negative concentration and empty breakpoint array safely", () => {
      expect(calculateAqiFromConcentration(-10, CPCB_PM25_BREAKPOINTS).aqi).toBe(0);
      expect(calculateAqiFromConcentration(100, []).aqi).toBe(500);
    });
  });

  describe("US EPA 2024 Breakpoints", () => {
    it("evaluates EPA 2024 revised standard boundaries", () => {
      expect(calculateAqiFromConcentration(9.0, EPA_2024_PM25_BREAKPOINTS)).toEqual({
        aqi: 50,
        category: "Good",
      });
      expect(calculateAqiFromConcentration(9.1, EPA_2024_PM25_BREAKPOINTS)).toEqual({
        aqi: 51,
        category: "Moderate",
      });
      expect(calculateAqiFromConcentration(35.4, EPA_2024_PM25_BREAKPOINTS)).toEqual({
        aqi: 100,
        category: "Moderate",
      });
      expect(calculateAqiFromConcentration(35.5, EPA_2024_PM25_BREAKPOINTS)).toEqual({
        aqi: 101,
        category: "Unhealthy for Sensitive Groups",
      });
    });
  });

  describe("Geographic Routing & Bands", () => {
    it("detects Indian coordinates correctly", () => {
      expect(isIndiaCoordinates(28.61, 77.23)).toBe(true); // Delhi
      expect(isIndiaCoordinates(19.07, 72.87)).toBe(true); // Mumbai
      expect(isIndiaCoordinates(51.5, -0.12)).toBe(false); // London
      expect(isIndiaCoordinates(40.71, -74.0)).toBe(false); // NYC
    });

    it("routes to CPCB in India and US EPA internationally", () => {
      const delhi = computeAqi(75, 28.61, 77.23);
      expect(delhi.indexName).toBe("India NAQI");
      expect(delhi.category).toBe("Moderate");

      const london = computeAqi(75, 51.5, -0.12);
      expect(london.indexName).toBe("US EPA (2024)");
      expect(london.category).toBe("Unhealthy");
    });

    it("provides contrast-safe band configurations for all categories", () => {
      const moderateBand = getAqiBandConfig("Moderate");
      expect(moderateBand.textColor).toBe("#1a1a1a"); // High contrast dark text on yellow
      expect(moderateBand.icon).toBeDefined();

      const severeBand = getAqiBandConfig("Severe");
      expect(severeBand.color).toBe("#4a148c");
      expect(severeBand.textColor).toBe("#ffffff");

      const unknownBand = getAqiBandConfig("NonExistent");
      expect(unknownBand.category).toBe("NonExistent");
    });
  });
});
