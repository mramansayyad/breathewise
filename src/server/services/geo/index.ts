import { fetchJson } from "../../lib/fetchJson.js";
import { globalCache } from "../../lib/ttlCache.js";
import { logger } from "../../lib/logger.js";

export interface GeoLocationResult {
  id: number;
  name: string;
  lat: number;
  lng: number;
  country: string;
  admin1?: string;
}

interface OpenMeteoGeoResponse {
  results?: {
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    country: string;
    admin1?: string;
  }[];
}

export class GeocodingService {
  /**
   * Searches for matching cities/regions using Open-Meteo keyless geocoding API.
   * Caches results for 24 hours (86,400,000 ms).
   */
  async searchCities(query: string): Promise<GeoLocationResult[]> {
    const trimmed = query.trim().toLowerCase();
    if (trimmed.length < 2) {
      return [];
    }

    const cacheKey = `geo:${trimmed}`;
    const TTL_24_HOURS = 24 * 60 * 60 * 1000;

    return globalCache.getOrSet<GeoLocationResult[]>(cacheKey, TTL_24_HOURS, async () => {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        trimmed
      )}&count=8&language=en&format=json`;

      logger.info({ query: trimmed }, "Querying geocoding API for city search");

      try {
        const data = await fetchJson<OpenMeteoGeoResponse>(url, {
          method: "GET",
          timeoutMs: 6000,
          retries: 1,
        });

        if (!data.results) {
          return [];
        }

        return data.results.map((r) => ({
          id: r.id,
          name: r.name,
          lat: Math.round(r.latitude * 100) / 100,
          lng: Math.round(r.longitude * 100) / 100,
          country: r.country,
          ...(r.admin1 ? { admin1: r.admin1 } : {}),
        }));
      } catch (err) {
        logger.warn({ err, query: trimmed }, "Geocoding lookup failed; returning empty results");
        return [];
      }
    });
  }
}

export const geocodingService = new GeocodingService();
