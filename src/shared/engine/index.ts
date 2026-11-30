import type { UserContext, AssistantPlan } from "../types.js";
import { calculatePersonalRisk } from "./risk.js";
import { generateSafetyAlerts } from "./alerts.js";
import { findBestOutdoorWindows } from "./windows.js";
import { generateDailyRoutine } from "./routine.js";
import { generateIndoorHacks } from "./indoor.js";
import { generateSustainableAlternatives } from "./alternatives.js";
import { simulateImpactWhatIf } from "../impact/emissions.js";

export * from "./risk.js";
export * from "./alerts.js";
export * from "./windows.js";
export * from "./routine.js";
export * from "./indoor.js";
export * from "./alternatives.js";
export * from "./rules.js";
export * from "./chatFallback.js";

/**
 * Pure master decision engine entry point.
 * Given a UserContext (air snapshot, household profile, timestamp, timezone),
 * produces a deterministic, transparent, and actionable AssistantPlan.
 */
export function generateAssistantPlan(context: UserContext): AssistantPlan {
  const { air, profile, timezone, now } = context;

  // 1. Calculate personal risk score & exposure triggers (Rule 2)
  const risk = calculatePersonalRisk(air, profile);

  // 2. Non-dismissible acute safety alerts (Rule 5 & Rule 4)
  const alerts = generateSafetyAlerts(air, profile);

  // 3. Timezone-aware outdoor window analysis (Rule 3)
  const bestWindows = findBestOutdoorWindows(air, timezone);

  // 4. Low-emission daily routines (P1)
  const routine = generateDailyRoutine(air, profile);

  // 5. Indoor air hacks and purifier ACH sizing (P2)
  const indoorHacks = generateIndoorHacks(air, profile);

  // 6. Clean alternatives and commute swaps (P3)
  const alternatives = generateSustainableAlternatives(air, profile);

  // 7. Direct quantified impact calculation (P5)
  const impacts = simulateImpactWhatIf(profile, air, {
    metroDaysPerWeek: profile.commute.daysPerWeek > 0 ? profile.commute.daysPerWeek : 5,
    purifierHoursPerDay: profile.home.purifier ? 12 : 8,
    heatingFuelSwap: profile.heating.mode === "coal-or-wood" || profile.heating.mode === "kerosene",
  });

  return {
    risk,
    alerts,
    bestWindows,
    routine,
    indoorHacks,
    alternatives,
    impacts,
    generatedAt: now || new Date().toISOString(),
  };
}
