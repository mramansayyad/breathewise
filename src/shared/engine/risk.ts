import type { AirSnapshot, HouseholdProfile, PersonalRisk } from "../types.js";

/**
 * Calculates household personal vulnerability and exposure risk score (0 - 100).
 * Rule 2:
 * - Base score is derived from the current AQI band.
 * - Vulnerable members (under 5, 65+, pregnancy, respiratory, heart condition) increase sensitivity.
 * - Commute profile (two-wheeler, outdoor exposure, daily distance) increases exposure weighting.
 */
export function calculatePersonalRisk(air: AirSnapshot, profile: HouseholdProfile): PersonalRisk {
  const triggers: string[] = [];
  const category = air.current.category.toLowerCase();

  // 1. Base Score from AQI Band
  let baseScore = 20;
  if (category.includes("good")) {
    baseScore = 15;
    triggers.push(`Air quality is ${air.current.category} (${air.current.aqi} AQI)`);
  } else if (category.includes("satisfactory")) {
    baseScore = 35;
    triggers.push(`Air quality is Satisfactory (${air.current.aqi} AQI)`);
  } else if (category.includes("moderate")) {
    baseScore = 55;
    triggers.push(`Air quality is Moderate (${air.current.aqi} AQI)`);
  } else if (category.includes("very poor") || category.includes("very unhealthy")) {
    baseScore = 88;
    triggers.push(`Air quality is Very Poor (${air.current.aqi} AQI)`);
  } else if (category.includes("poor") || category.includes("unhealthy")) {
    baseScore = 75;
    triggers.push(`Air quality is Poor / Unhealthy (${air.current.aqi} AQI)`);
  } else if (category.includes("severe") || category.includes("hazardous")) {
    baseScore = 95;
    triggers.push(
      `Air quality is Severe (${air.current.aqi} AQI, PM2.5: ${air.current.pollutants.pm25} µg/m³)`
    );
  }

  // 2. Vulnerability multipliers
  let vulnerabilityAdd = 0;
  if (profile.members.under5 > 0) {
    vulnerabilityAdd += 10;
    triggers.push(`Child under 5 at home (${profile.members.under5})`);
  }
  if (profile.members.age65plus > 0) {
    vulnerabilityAdd += 10;
    triggers.push(`Elderly resident at home (${profile.members.age65plus} age 65+)`);
  }
  if (profile.members.pregnant) {
    vulnerabilityAdd += 10;
    triggers.push("Pregnancy in household");
  }
  if (profile.sensitivities.respiratory) {
    vulnerabilityAdd += 15;
    triggers.push("Pre-existing respiratory sensitivity (e.g. Asthma/COPD)");
  }
  if (profile.sensitivities.heart) {
    vulnerabilityAdd += 15;
    triggers.push("Pre-existing cardiovascular sensitivity");
  }

  // 3. Exposure modifiers
  let exposureAdd = 0;
  if (profile.commute.mode === "two-wheeler") {
    exposureAdd += 10;
    triggers.push(
      `High direct outdoor exposure mode: Two-wheeler (${profile.commute.kmOneWay} km one-way)`
    );
  } else if (profile.commute.mode === "walk" || profile.commute.mode === "cycle") {
    exposureAdd += 12;
    triggers.push(
      `Active outdoor commute (${profile.commute.mode}, ${profile.commute.kmOneWay} km)`
    );
  } else if (profile.commute.mode === "wfh") {
    exposureAdd -= 8;
    triggers.push("Work from home reduces outdoor transit exposure");
  }

  if (profile.habits.outdoorExercise === "morning") {
    exposureAdd += 6;
    triggers.push("Morning outdoor exercise during typical winter temperature inversion hours");
  }

  const rawScore = baseScore + Math.min(vulnerabilityAdd, 25) + exposureAdd;
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  let label: PersonalRisk["label"] = "Low";
  if (score >= 85) label = "Severe";
  else if (score >= 70) label = "Very High";
  else if (score >= 50) label = "High";
  else if (score >= 30) label = "Moderate";

  return {
    score,
    label,
    band: air.current.category,
    triggers,
  };
}
