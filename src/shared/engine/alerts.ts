import type { AirSnapshot, HouseholdProfile, SafetyAlert } from "../types.js";

/**
 * Generates mandatory, pinned safety alerts for acute hazards.
 * Rule 5:
 * - Carbon Monoxide (CO) warning when combustion fuels (coal, wood, kerosene) are used in unventilated living spaces.
 * - Acute health warnings for respiratory / cardiovascular conditions on Poor, Very Poor, and Severe days.
 * Strictly non-diagnostic; always emphasizes emergency medical attention when red-flag symptoms arise.
 */
export function generateSafetyAlerts(
  air: AirSnapshot,
  profile: HouseholdProfile
): SafetyAlert[] {
  const alerts: SafetyAlert[] = [];

  // 1. Carbon Monoxide Poisoning Danger (Rule 5 & Rule 4)
  if (
    profile.heating.mode === "coal-or-wood" ||
    profile.heating.mode === "kerosene" ||
    profile.cooking.fuel === "biomass"
  ) {
    alerts.push({
      id: "alert-co-hazard",
      title: "CRITICAL: Carbon Monoxide & Smoke Hazard in Closed Space",
      message:
        "Using biomass, coal, wood, or kerosene heaters indoors creates deadly Carbon Monoxide (CO) and extreme fine particulate levels. Carbon monoxide is an invisible, odorless gas that causes suffocation. NEVER seal doors or windows in a room where open-flame combustion occurs.",
      severity: "critical",
      actionNeeded:
        "Extinguish open-flame heaters immediately or maintain continuous outdoor ventilation. Switch to electric radiant/oil heaters or heavy thermal blankets as a safe alternative.",
      dismissible: false,
    });
  }

  // 2. Respiratory & Cardiac Vulnerability Red-Flag Warning
  const isHighSmog =
    air.current.pollutants.pm25 > 90 ||
    air.current.category.toLowerCase().includes("poor") ||
    air.current.category.toLowerCase().includes("severe") ||
    air.current.category.toLowerCase().includes("unhealthy");

  if (isHighSmog && (profile.sensitivities.respiratory || profile.sensitivities.heart)) {
    const condition = profile.sensitivities.respiratory
      ? "respiratory sensitivity (asthma/COPD)"
      : "cardiovascular condition";

    alerts.push({
      id: "alert-health-watch",
      title: `High Smog Alert for Sensitive Conditions (${condition})`,
      message: `Current PM2.5 of ${air.current.pollutants.pm25} µg/m³ (${air.current.category}) severely irritates airways and stresses the circulatory system. Monitor for red-flag symptoms: sudden shortness of breath, chest tightness, wheezing, coughing, or unusual dizziness.`,
      severity: "critical",
      actionNeeded:
        "Remain inside a filtered clean room with windows closed. Keep emergency inhalers/prescribed emergency medications accessible. Seek immediate urgent medical care if severe breathlessness occurs.",
      dismissible: false,
    });
  }

  return alerts;
}
