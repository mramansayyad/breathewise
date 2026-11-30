import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AirSnapshot } from "../../../shared/types.js";
import { AirSnapshotSchema } from "../../../shared/schemas.js";
import type { AirQualityProvider } from "./types.js";
import { logger } from "../../lib/logger.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export class FixtureAirQualityProvider implements AirQualityProvider {
  public readonly name = "fixture";

  private getFixturePath(filename: string): string {
    // Looks for fixtures relative to project root
    return path.resolve(__dirname, "../../../../fixtures", filename);
  }

  async getAirQuality(lat: number, lng: number): Promise<AirSnapshot> {
    logger.info({ lat, lng }, "Loading offline air quality fixture");

    let filename = "severe-winter-delhi.json";
    if (lat < 15 && lng > 75) {
      // Southern India / Bengaluru region mock clean day
      filename = "clean-day.json";
    } else if (lat < 21 && lng < 75) {
      // Coastal West / Mumbai region mock moderate day
      filename = "moderate-day.json";
    }

    try {
      const filePath = this.getFixturePath(filename);
      const raw = await fs.readFile(filePath, "utf-8");
      const parsed = JSON.parse(raw);

      // Refresh dynamic properties to match requested location and current timestamp
      const snapshot: AirSnapshot = {
        ...parsed,
        location: {
          ...parsed.location,
          lat,
          lng,
        },
        fetchedAt: new Date().toISOString(),
      };

      return AirSnapshotSchema.parse(snapshot);
    } catch (err) {
      logger.error({ err, filename }, "Failed reading fixture file");
      // Fallback in-memory fixture
      return AirSnapshotSchema.parse({
        location: { lat, lng, name: "Offline Region", timezone: "Asia/Kolkata" },
        current: {
          aqi: 280,
          category: "Poor",
          indexName: "India NAQI",
          dominantPollutant: "pm25",
          pollutants: { pm25: 110, pm10: 175 },
        },
        hourly: [{ time: new Date().toISOString(), pm25: 110, aqi: 280 }],
        source: "fixture",
        fetchedAt: new Date().toISOString(),
      });
    }
  }
}
