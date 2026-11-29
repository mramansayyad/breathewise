/**
 * Official Air Quality Index (AQI) Breakpoints & Normalisation.
 *
 * Sources:
 * 1. Central Pollution Control Board (CPCB), Ministry of Environment, Forest & Climate Change, Govt. of India:
 *    "National Air Quality Index" (NAQI) Final Report (2014, updated standards).
 *    PM2.5 24-hr concentration breakpoints:
 *      0 - 30   µg/m³ -> Good (0 - 50)
 *      31 - 60  µg/m³ -> Satisfactory (51 - 100)
 *      61 - 90  µg/m³ -> Moderate (101 - 200)
 *      91 - 120 µg/m³ -> Poor (201 - 300)
 *      121 - 250 µg/m³ -> Very Poor (301 - 400)
 *      > 250    µg/m³ -> Severe (401 - 500)
 *
 * 2. United States Environmental Protection Agency (US EPA):
 *    "Revisions to the Air Quality Index for Particulate Matter" (Final Rule, February 2024).
 *    PM2.5 24-hr concentration breakpoints:
 *      0.0 - 9.0   µg/m³ -> Good (0 - 50)
 *      9.1 - 35.4  µg/m³ -> Moderate (51 - 100)
 *      35.5 - 55.4 µg/m³ -> Unhealthy for Sensitive Groups (101 - 150)
 *      55.5 - 125.4 µg/m³ -> Unhealthy (151 - 200)
 *      125.5 - 225.4 µg/m³ -> Very Unhealthy (201 - 300)
 *      225.5 - 500.0 µg/m³ -> Hazardous (301 - 500)
 */

export interface BreakpointRange {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
  category: string;
}

export const CPCB_PM25_BREAKPOINTS: BreakpointRange[] = [
  { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50, category: "Good" },
  { cLow: 30.1, cHigh: 60, iLow: 51, iHigh: 100, category: "Satisfactory" },
  { cLow: 60.1, cHigh: 90, iLow: 101, iHigh: 200, category: "Moderate" },
  { cLow: 90.1, cHigh: 120, iLow: 201, iHigh: 300, category: "Poor" },
  { cLow: 120.1, cHigh: 250, iLow: 301, iHigh: 400, category: "Very Poor" },
  { cLow: 250.1, cHigh: 500, iLow: 401, iHigh: 500, category: "Severe" },
];

export const EPA_2024_PM25_BREAKPOINTS: BreakpointRange[] = [
  { cLow: 0.0, cHigh: 9.0, iLow: 0, iHigh: 50, category: "Good" },
  { cLow: 9.1, cHigh: 35.4, iLow: 51, iHigh: 100, category: "Moderate" },
  { cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150, category: "Unhealthy for Sensitive Groups" },
  { cLow: 55.5, cHigh: 125.4, iLow: 151, iHigh: 200, category: "Unhealthy" },
  { cLow: 125.5, cHigh: 225.4, iLow: 201, iHigh: 300, category: "Very Unhealthy" },
  { cLow: 225.5, cHigh: 500.0, iLow: 301, iHigh: 500, category: "Hazardous" },
];

/**
 * Linearly interpolates index value from concentration using standard EPA/CPCB equation:
 * I = ((iHigh - iLow) / (cHigh - cLow)) * (C - cLow) + iLow
 */
export function calculateAqiFromConcentration(
  concentration: number,
  breakpoints: BreakpointRange[]
): { aqi: number; category: string } {
  if (concentration < 0) {
    return { aqi: 0, category: breakpoints[0]?.category ?? "Good" };
  }

  for (const bp of breakpoints) {
    if (concentration <= bp.cHigh) {
      const calculated = Math.round(
        ((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (concentration - bp.cLow) + bp.iLow
      );
      return {
        aqi: Math.min(Math.max(calculated, bp.iLow), bp.iHigh),
        category: bp.category,
      };
    }
  }

  // Beyond highest breakpoint (Severe/Hazardous off-scale)
  const last = breakpoints[breakpoints.length - 1];
  if (!last) return { aqi: 500, category: "Severe" };

  const offScaleAqi = Math.round(
    ((last.iHigh - last.iLow) / (last.cHigh - last.cLow)) * (concentration - last.cLow) + last.iLow
  );
  return {
    aqi: Math.min(Math.max(offScaleAqi, 401), 999),
    category: last.category,
  };
}

/**
 * Determines whether coordinates belong roughly to India (approximate bounding box)
 * Lat: 6.5°N - 37.5°N, Lng: 68.0°E - 97.5°E
 */
export function isIndiaCoordinates(lat: number, lng: number): boolean {
  return lat >= 6.5 && lat <= 37.5 && lng >= 68.0 && lng <= 97.5;
}

/**
 * Computes the canonical AQI and category for a PM2.5 concentration given coordinates.
 */
export function computeAqi(
  pm25Concentration: number,
  lat?: number,
  lng?: number
): { aqi: number; category: string; indexName: string } {
  const isIndia = lat !== undefined && lng !== undefined && isIndiaCoordinates(lat, lng);
  const breakpoints = isIndia ? CPCB_PM25_BREAKPOINTS : EPA_2024_PM25_BREAKPOINTS;
  const result = calculateAqiFromConcentration(pm25Concentration, breakpoints);

  return {
    aqi: result.aqi,
    category: result.category,
    indexName: isIndia ? "India NAQI" : "US EPA (2024)",
  };
}
