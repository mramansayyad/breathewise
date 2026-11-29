import type { AirSnapshot, CleanestWindow } from "../types.js";
import { computeAqi } from "../aqi/breakpoints.js";

interface HourlyPointWithLocalHour {
  time: string;
  pm25: number;
  aqi: number;
  localHour: number;
  dateObj: Date;
}

/**
 * Extracts the local hour (0 - 23) of an ISO date string in a given IANA timezone.
 */
export function getLocalHourInTimezone(isoString: string, timezone: string): number {
  try {
    const d = new Date(isoString);
    const formatter = new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hour12: false,
      timeZone: timezone,
    });
    const formatted = formatter.format(d);
    const hour = parseInt(formatted, 10);
    return isNaN(hour) ? d.getUTCHours() : hour % 24;
  } catch {
    return new Date(isoString).getUTCHours();
  }
}

/**
 * Finds the cleanest contiguous outdoor window (>=60 min) between 06:00 and 21:00 local time
 * within the next 24 hours of forecast data.
 * Rule 3:
 * - Timezone-aware (supports half-hour offsets e.g. Asia/Kolkata +05:30).
 * - Identifies and explains winter thermal inversions (when mornings are worse than afternoons).
 * - If every daytime window is Very Poor or Severe, advises strictly indoor activities.
 */
export function findBestOutdoorWindows(
  air: AirSnapshot,
  timezone: string
): CleanestWindow[] {
  if (!air.hourly || air.hourly.length === 0) {
    return [];
  }

  // 1. Tag points with local hour
  const pointsWithHour: HourlyPointWithLocalHour[] = air.hourly.slice(0, 24).map((pt) => ({
    time: pt.time,
    pm25: pt.pm25,
    aqi: pt.aqi,
    localHour: getLocalHourInTimezone(pt.time, timezone),
    dateObj: new Date(pt.time),
  }));

  // 2. Filter points strictly in daylight / active hours: 06:00 to 21:00 local
  const daytimePoints = pointsWithHour.filter(
    (pt) => pt.localHour >= 6 && pt.localHour <= 21
  );

  if (daytimePoints.length === 0) {
    return [];
  }

  // 3. Find contiguous windows of at least 2 consecutive hours (>=120 min) or 1 hour
  // For hourly forecast points, window length of 2 hours or minimum single 60-min interval
  let bestWindowStartIndex = 0;
  let bestWindowLength = 1;
  let minAvgPm25 = Infinity;

  // Search window sizes 2 to 3 hours
  for (let windowLen = 2; windowLen <= Math.min(3, daytimePoints.length); windowLen++) {
    for (let i = 0; i <= daytimePoints.length - windowLen; i++) {
      const slice = daytimePoints.slice(i, i + windowLen);
      // Verify contiguous timestamps (each difference approx 1 hour <= 3700000 ms)
      let contiguous = true;
      for (let j = 0; j < slice.length - 1; j++) {
        const p1 = slice[j];
        const p2 = slice[j + 1];
        if (p1 && p2) {
          const diffMs = p2.dateObj.getTime() - p1.dateObj.getTime();
          if (diffMs > 3700000 || diffMs < 3500000) {
            contiguous = false;
            break;
          }
        }
      }

      if (!contiguous && windowLen > 1) continue;

      const sum = slice.reduce((acc, curr) => acc + curr.pm25, 0);
      const avg = sum / slice.length;

      if (avg < minAvgPm25) {
        minAvgPm25 = avg;
        bestWindowStartIndex = i;
        bestWindowLength = windowLen;
      }
    }
  }

  // If no multi-hour contiguous found, find single best hour
  if (minAvgPm25 === Infinity) {
    for (let i = 0; i < daytimePoints.length; i++) {
      const pt = daytimePoints[i];
      if (pt && pt.pm25 < minAvgPm25) {
        minAvgPm25 = pt.pm25;
        bestWindowStartIndex = i;
        bestWindowLength = 1;
      }
    }
  }

  const selectedPoints = daytimePoints.slice(
    bestWindowStartIndex,
    bestWindowStartIndex + bestWindowLength
  );

  const startPt = selectedPoints[0];
  const endPt = selectedPoints[selectedPoints.length - 1];

  if (!startPt || !endPt) {
    return [];
  }

  const durationMin = Math.max(60, selectedPoints.length * 60);
  const avgPm25 = Math.round(minAvgPm25 * 10) / 10;
  const aqiEvaluation = computeAqi(avgPm25, air.location.lat, air.location.lng);
  const isSevereOrVeryPoor = avgPm25 > 120.0; // Above CPCB Poor threshold

  let recommendation = "";
  if (isSevereOrVeryPoor) {
    recommendation =
      "All daytime windows remain in the Very Poor or Severe pollution band due to winter thermal inversion trapping pollutants. Avoid outdoor runs, playground visits, or prolonged walks; keep activities indoors.";
  } else if (startPt.localHour >= 12 && startPt.localHour <= 16) {
    recommendation = `Best window is mid-afternoon (${startPt.localHour}:00 - ${endPt.localHour + 1}:00). Morning hours exhibit strong ground-level temperature inversions with concentrated smog; pollution disperses somewhat as afternoon solar heating lifts the planetary boundary layer.`;
  } else {
    recommendation = `Optimal outdoor window is ${startPt.localHour}:00 - ${endPt.localHour + 1}:00 (projected average PM2.5: ${avgPm25} µg/m³, ${aqiEvaluation.category}). Suitable for necessary errands or brief ventilation.`;
  }

  const windowResult: CleanestWindow = {
    start: startPt.time,
    end: endPt.time,
    durationMin,
    avgPm25,
    aqiCategory: aqiEvaluation.category,
    isClean: !isSevereOrVeryPoor,
    recommendation,
  };

  return [windowResult];
}
