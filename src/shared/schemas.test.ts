import { describe, it, expect } from "vitest";
import {
  LocationSchema,
  PollutantsSchema,
  HouseholdProfileSchema,
  ChatRequestSchema,
} from "./schemas.js";

describe("Strict Zod Schemas Validation", () => {
  describe("LocationSchema", () => {
    it("accepts valid geographic coordinates", () => {
      const valid = { lat: 28.61, lng: 77.23, name: "Delhi", timezone: "Asia/Kolkata" };
      expect(LocationSchema.parse(valid)).toEqual(valid);
    });

    it("rejects invalid latitude and longitude", () => {
      expect(() =>
        LocationSchema.parse({ lat: 95, lng: 77.23, name: "North Pole", timezone: "UTC" })
      ).toThrow();
      expect(() =>
        LocationSchema.parse({ lat: 28.61, lng: 200, name: "Out of Bounds", timezone: "UTC" })
      ).toThrow();
    });

    it("rejects unrecognized extra fields (.strict())", () => {
      expect(() =>
        LocationSchema.parse({
          lat: 28.61,
          lng: 77.23,
          name: "Delhi",
          timezone: "Asia/Kolkata",
          maliciousPayload: "<script>",
        })
      ).toThrow();
    });
  });

  describe("PollutantsSchema", () => {
    it("accepts valid non-negative concentrations", () => {
      const valid = { pm25: 180.5, pm10: 290.0, no2: 45.0 };
      expect(PollutantsSchema.parse(valid)).toEqual(valid);
    });

    it("rejects negative pollutant values", () => {
      expect(() => PollutantsSchema.parse({ pm25: -5, pm10: 20 })).toThrow();
    });
  });

  describe("HouseholdProfileSchema", () => {
    it("accepts default values when optional fields are omitted", () => {
      const parsed = HouseholdProfileSchema.parse({});
      expect(parsed.members.adults).toBe(2);
      expect(parsed.home.ceilingM).toBe(3);
      expect(parsed.commute.mode).toBe("two-wheeler");
    });

    it("rejects invalid commute mode enum", () => {
      expect(() =>
        HouseholdProfileSchema.parse({
          commute: { mode: "helicopter", kmOneWay: 10, daysPerWeek: 5, canWfh: false },
        })
      ).toThrow();
    });
  });

  describe("ChatRequestSchema", () => {
    it("rejects messages exceeding 1000 characters", () => {
      const longMessage = "a".repeat(1001);
      expect(() =>
        ChatRequestSchema.parse({
          message: longMessage,
          history: [],
          context: {
            air: {
              location: { lat: 28.61, lng: 77.23, name: "Delhi", timezone: "Asia/Kolkata" },
              current: {
                aqi: 200,
                category: "Poor",
                indexName: "India NAQI",
                dominantPollutant: "pm25",
                pollutants: { pm25: 100, pm10: 150 },
              },
              hourly: [{ time: "2026-11-29T10:00:00Z", pm25: 100, aqi: 200 }],
              source: "fixture",
              fetchedAt: "2026-11-29T08:00:00.000Z",
            },
            profile: HouseholdProfileSchema.parse({}),
            now: "2026-11-29T10:00:00Z",
            timezone: "Asia/Kolkata",
          },
        })
      ).toThrow();
    });
  });
});
