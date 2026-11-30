import type { AirSnapshot } from "../../../shared/types.js";
import { config } from "../../config.js";
import { globalCache } from "../../lib/ttlCache.js";
import { logger } from "../../lib/logger.js";
import { GoogleAirQualityProvider } from "./google.js";
import { OpenMeteoAirQualityProvider } from "./openMeteo.js";
import { FixtureAirQualityProvider } from "./fixture.js";

export * from "./types.js";
export * from "./google.js";
export * from "./openMeteo.js";
export * from "./fixture.js";

export class AirQualityService {
  private readonly googleProvider?: GoogleAirQualityProvider;
  private readonly openMeteoProvider: OpenMeteoAirQualityProvider;
  private readonly fixtureProvider: FixtureAirQualityProvider;

  constructor() {
    if (config.GOOGLE_MAPS_API_KEY && config.GOOGLE_MAPS_API_KEY.trim() !== "") {
      this.googleProvider = new GoogleAirQualityProvider(config.GOOGLE_MAPS_API_KEY.trim());
    }
    this.openMeteoProvider = new OpenMeteoAirQualityProvider();
    this.fixtureProvider = new FixtureAirQualityProvider();
  }

  /**
   * Fetches air quality with automatic fallback chain:
   * Google Maps API (if keyed) -> Open-Meteo (keyless) -> Offline Fixture
   * Caches for 15 minutes using coordinates rounded to 2 decimal places (~1 km).
   */
  async getAirSnapshot(lat: number, lng: number): Promise<AirSnapshot> {
    const latRounded = Math.round(lat * 100) / 100;
    const lngRounded = Math.round(lng * 100) / 100;
    const cacheKey = `air:${latRounded}:${lngRounded}`;
    const TTL_15_MIN = 15 * 60 * 1000;

    return globalCache.getOrSet<AirSnapshot>(cacheKey, TTL_15_MIN, async () => {
      // 1. Try Google if configured
      if (this.googleProvider) {
        try {
          return await this.googleProvider.getAirQuality(latRounded, lngRounded);
        } catch (err) {
          logger.warn({ err }, "Google Air Quality API call failed; falling back to Open-Meteo");
        }
      }

      // 2. Try Open-Meteo (keyless)
      try {
        return await this.openMeteoProvider.getAirQuality(latRounded, lngRounded);
      } catch (err) {
        logger.warn({ err }, "Open-Meteo API call failed; falling back to offline fixture");
      }

      // 3. Guaranteed offline fixture fallback
      return await this.fixtureProvider.getAirQuality(latRounded, lngRounded);
    });
  }

  getProviderAttribution(source: string): string {
    if (source === "google") {
      return "Data provided by Google Maps Platform Air Quality API";
    }
    if (source === "open-meteo") {
      return "Data provided by Open-Meteo Air Quality API (CC BY 4.0)";
    }
    return "Data from BreatheWise local validation fixture (Offline)";
  }
}

export const airQualityService = new AirQualityService();
