import type { AirSnapshot, HourlyPoint } from "../../../shared/types.js";
import { computeAqi } from "../../../shared/aqi/breakpoints.js";
import { AirSnapshotSchema } from "../../../shared/schemas.js";
import type { AirQualityProvider } from "./types.js";
import { fetchJson } from "../../lib/fetchJson.js";
import { logger } from "../../lib/logger.js";

interface GoogleIndex {
  code: string;
  displayName: string;
  aqi: number;
  category: string;
}

interface GooglePollutant {
  code: string;
  concentration?: {
    value: number;
    units: string;
  };
}

interface GoogleCurrentConditionsResponse {
  dateTime: string;
  regionCode?: string;
  indexes?: GoogleIndex[];
  pollutants?: GooglePollutant[];
  healthRecommendations?: Record<string, string>;
}

interface GoogleForecastResponse {
  hourlyForecast?: {
    dateTime: string;
    indexes?: GoogleIndex[];
    pollutants?: GooglePollutant[];
  }[];
}

export class GoogleAirQualityProvider implements AirQualityProvider {
  public readonly name = "google";
  private readonly apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async getAirQuality(lat: number, lng: number): Promise<AirSnapshot> {
    logger.info({ lat, lng }, "Fetching live air quality from Google Maps Air Quality API");

    const currentUrl = `https://airquality.googleapis.com/v1/currentConditions:lookup?key=${this.apiKey}`;
    const requestBody = {
      location: {
        latitude: lat,
        longitude: lng,
      },
      extraComputations: [
        "HEALTH_RECOMMENDATIONS",
        "DOMINANT_POLLUTANT_CONCENTRATION",
        "POLLUTANT_CONCENTRATION",
        "LOCAL_AQI",
      ],
    };

    const currentData = await fetchJson<GoogleCurrentConditionsResponse>(currentUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
      timeoutMs: 8000,
      retries: 1,
    });

    // Extract pollutants
    let pm25 = 35;
    let pm10 = 55;
    let no2: number | undefined;
    let o3: number | undefined;
    let so2: number | undefined;
    let co: number | undefined;

    if (currentData.pollutants) {
      for (const p of currentData.pollutants) {
        const val = p.concentration?.value;
        if (val !== undefined && val !== null) {
          if (p.code === "pm25") pm25 = val;
          else if (p.code === "pm10") pm10 = val;
          else if (p.code === "no2") no2 = val;
          else if (p.code === "o3") o3 = val;
          else if (p.code === "so2") so2 = val;
          else if (p.code === "co") co = val;
        }
      }
    }

    // Determine canonical AQI & local index
    const primaryIndex =
      currentData.indexes?.find((i) => i.code.includes("cpcb") || i.code.includes("ind")) ??
      currentData.indexes?.[0];

    const fallbackAqi = computeAqi(pm25, lat, lng);
    const finalAqi = primaryIndex?.aqi ?? fallbackAqi.aqi;
    const finalCategory = primaryIndex?.category ?? fallbackAqi.category;
    const finalIndexName = primaryIndex?.displayName ?? fallbackAqi.indexName;

    // Fetch forecast if possible
    const hourlyPoints: HourlyPoint[] = [];
    try {
      const forecastUrl = `https://airquality.googleapis.com/v1/forecast:lookup?key=${this.apiKey}`;
      const forecastData = await fetchJson<GoogleForecastResponse>(forecastUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          location: { latitude: lat, longitude: lng },
          period: {
            startTime: new Date().toISOString(),
            endTime: new Date(Date.now() + 24 * 3600000).toISOString(),
          },
        }),
        timeoutMs: 6000,
        retries: 0,
      });

      if (forecastData.hourlyForecast) {
        for (const item of forecastData.hourlyForecast) {
          const ptPm25 =
            item.pollutants?.find((p) => p.code === "pm25")?.concentration?.value ?? pm25;
          const ptAqi = item.indexes?.[0]?.aqi ?? computeAqi(ptPm25, lat, lng).aqi;
          hourlyPoints.push({
            time: item.dateTime,
            pm25: Math.round(ptPm25 * 10) / 10,
            aqi: ptAqi,
          });
        }
      }
    } catch {
      logger.warn("Google forecast lookup unavailable; extrapolating hourly curve");
    }

    // Ensure 24h points
    if (hourlyPoints.length < 24) {
      const now = Date.now();
      for (let i = 0; i < 24; i++) {
        hourlyPoints.push({
          time: new Date(now + i * 3600000).toISOString(),
          pm25,
          aqi: finalAqi,
        });
      }
    }

    const snapshot: AirSnapshot = {
      location: {
        lat,
        lng,
        name: `Coordinates (${lat.toFixed(2)}°, ${lng.toFixed(2)}°)`,
        timezone: "Asia/Kolkata",
      },
      current: {
        aqi: finalAqi,
        category: finalCategory,
        indexName: finalIndexName,
        dominantPollutant: "pm25",
        pollutants: {
          pm25: Math.round(pm25 * 10) / 10,
          pm10: Math.round(pm10 * 10) / 10,
          no2: no2 !== undefined ? Math.round(no2 * 10) / 10 : undefined,
          o3: o3 !== undefined ? Math.round(o3 * 10) / 10 : undefined,
          so2: so2 !== undefined ? Math.round(so2 * 10) / 10 : undefined,
          co: co !== undefined ? Math.round(co * 10) / 10 : undefined,
        },
      },
      hourly: hourlyPoints,
      healthRecommendations: currentData.healthRecommendations,
      source: "google",
      fetchedAt: new Date().toISOString(),
    };

    return AirSnapshotSchema.parse(snapshot);
  }
}
