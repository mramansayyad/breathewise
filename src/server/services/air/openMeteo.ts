import type { AirSnapshot, HourlyPoint } from "../../../shared/types.js";
import { computeAqi } from "../../../shared/aqi/breakpoints.js";
import { AirSnapshotSchema } from "../../../shared/schemas.js";
import type { AirQualityProvider } from "./types.js";
import { fetchJson } from "../../lib/fetchJson.js";
import { logger } from "../../lib/logger.js";

interface OpenMeteoResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  current?: {
    pm2_5?: number;
    pm10?: number;
    carbon_monoxide?: number;
    nitrogen_dioxide?: number;
    sulphur_dioxide?: number;
    ozone?: number;
    us_aqi?: number;
  };
  hourly?: {
    time: string[];
    pm2_5?: (number | null)[];
    us_aqi?: (number | null)[];
  };
}

export class OpenMeteoAirQualityProvider implements AirQualityProvider {
  public readonly name = "open-meteo";

  async getAirQuality(lat: number, lng: number): Promise<AirSnapshot> {
    const url =
      `https://air-quality-api.open-meteo.com/v1/air-quality?` +
      `latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}` +
      `&current=pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,us_aqi` +
      `&hourly=pm2_5,us_aqi` +
      `&timezone=auto&forecast_days=3`;

    logger.info({ lat, lng }, "Fetching live air quality from Open-Meteo API (keyless)");

    const data = await fetchJson<OpenMeteoResponse>(url, {
      method: "GET",
      timeoutMs: 8000,
      retries: 1,
    });

    const currentPm25 = data.current?.pm2_5 ?? 25;
    const currentPm10 = data.current?.pm10 ?? 45;
    const aqiCalc = computeAqi(currentPm25, lat, lng);

    const timezone = data.timezone || "UTC";

    // Map hourly forecast
    const hourlyPoints: HourlyPoint[] = [];
    if (data.hourly?.time && data.hourly.pm2_5) {
      const times = data.hourly.time;
      const pmValues = data.hourly.pm2_5;
      const aqiValues = data.hourly.us_aqi || [];

      for (let i = 0; i < Math.min(times.length, 72); i++) {
        const timeStr = times[i];
        const pm = pmValues[i];
        if (timeStr && pm !== null && pm !== undefined) {
          const ptAqi = aqiValues[i] ?? computeAqi(pm, lat, lng).aqi;
          hourlyPoints.push({
            time: timeStr.includes("Z") || timeStr.includes("+") ? timeStr : `${timeStr}:00Z`,
            pm25: Math.round(pm * 10) / 10,
            aqi: Math.round(ptAqi),
          });
        }
      }
    }

    // Ensure at least 24 points or construct fallback hourly from current
    if (hourlyPoints.length < 24) {
      const now = Date.now();
      for (let i = 0; i < 24; i++) {
        const t = new Date(now + i * 3600000).toISOString();
        hourlyPoints.push({
          time: t,
          pm25: currentPm25,
          aqi: aqiCalc.aqi,
        });
      }
    }

    const snapshot: AirSnapshot = {
      location: {
        lat,
        lng,
        name: `Coordinates (${lat.toFixed(2)}°, ${lng.toFixed(2)}°)`,
        timezone,
      },
      current: {
        aqi: aqiCalc.aqi,
        category: aqiCalc.category,
        indexName: aqiCalc.indexName,
        universalAqi: data.current?.us_aqi,
        dominantPollutant: "pm25",
        pollutants: {
          pm25: Math.round(currentPm25 * 10) / 10,
          pm10: Math.round(currentPm10 * 10) / 10,
          no2: data.current?.nitrogen_dioxide
            ? Math.round(data.current.nitrogen_dioxide * 10) / 10
            : undefined,
          o3: data.current?.ozone ? Math.round(data.current.ozone * 10) / 10 : undefined,
          so2: data.current?.sulphur_dioxide
            ? Math.round(data.current.sulphur_dioxide * 10) / 10
            : undefined,
          co: data.current?.carbon_monoxide
            ? Math.round(data.current.carbon_monoxide * 10) / 10
            : undefined,
        },
      },
      hourly: hourlyPoints,
      source: "open-meteo",
      fetchedAt: new Date().toISOString(),
    };

    return AirSnapshotSchema.parse(snapshot);
  }
}
