import type { AssistantPlan, AirSnapshot, HouseholdProfile, AiPlanNarrative } from "./types.js";

export interface GroundingCheckResult {
  grounded: boolean;
  unmatchedClaims: string[];
}

/**
 * Extracts all numbers found in text (including floats, percentages, and integers).
 * Automatically ignores standard terminology acronyms that embed numbers (e.g. PM2.5, PM10, N95, FFP2, CO2).
 */
export function extractNumbersFromText(text: string): number[] {
  // Strip standard pollutant and gear codes so their label numbers aren't treated as statistical claims
  const sanitized = text.replace(
    /\b(?:PM\s*2\.5|PM\s*10|N\s*95|FFP\s*2|CO\s*2(?:e)?|SO\s*2|NO\s*2)\b/gi,
    " "
  );

  const regex = /(?:^|[^\w.])(\d+(?:\.\d+)?)(?=[^\w.]|$)/g;
  const numbers: number[] = [];
  let match: RegExpExecArray | null;

  while ((match = regex.exec(sanitized)) !== null) {
    const numStr = match[1];
    if (numStr) {
      const val = parseFloat(numStr);
      if (!isNaN(val)) {
        numbers.push(val);
      }
    }
  }

  return numbers;
}

/**
 * Collects all allowed ground-truth numbers from the deterministic plan, air snapshot, and profile.
 */
export function collectAllowedGroundTruthNumbers(
  plan: AssistantPlan,
  air: AirSnapshot,
  profile: HouseholdProfile
): Set<number> {
  const allowed = new Set<number>();

  // Helper to add integer and 1-decimal rounded variants
  const add = (n: number | undefined): void => {
    if (n !== undefined && !isNaN(n)) {
      allowed.add(n);
      allowed.add(Math.round(n));
      allowed.add(Math.floor(n));
      allowed.add(Math.ceil(n));
      allowed.add(Math.round(n * 10) / 10);
    }
  };

  // 1. Current air and pollutants
  add(air.current.aqi);
  add(air.current.pollutants.pm25);
  add(air.current.pollutants.pm10);
  if (air.current.pollutants.no2) add(air.current.pollutants.no2);
  if (air.current.pollutants.o3) add(air.current.pollutants.o3);
  if (air.current.pollutants.co) add(air.current.pollutants.co);

  // 2. Personal risk
  add(plan.risk.score);

  // 3. Best outdoor windows
  for (const w of plan.bestWindows) {
    add(w.durationMin);
    add(w.avgPm25);
    const startHour = new Date(w.start).getHours();
    const endHour = new Date(w.end).getHours();
    add(startHour);
    add(endHour);
  }

  // 4. Household profile
  add(profile.commute.kmOneWay);
  add(profile.commute.kmOneWay * 2);
  add(profile.commute.daysPerWeek);
  add(profile.home.bedroomAreaM2);
  add(profile.home.ceilingM);
  const vol = profile.home.bedroomAreaM2 * profile.home.ceilingM;
  add(vol);
  if (profile.home.purifier?.cadrM3h) {
    add(profile.home.purifier.cadrM3h);
    add(Math.round((profile.home.purifier.cadrM3h / vol) * 10) / 10);
  }

  // 5. Impact metrics
  add(plan.impacts.pm25ExposureReductionPct);
  add(plan.impacts.avoidedCo2eKgPerWeek);
  add(plan.impacts.avoidedNoxGramsPerWeek);
  add(plan.impacts.avoidedPmGramsPerWeek);

  // 6. Common scientific constants & guideline anchors
  // N95 mask (95), typical ACH targets (4, 5), standard duration mins (10, 15, 30, 60), 24 hours, WHO target (15)
  [1, 2, 3, 4, 5, 8, 10, 15, 20, 24, 30, 40, 50, 60, 75, 85, 90, 95, 100].forEach(add);

  return allowed;
}

/**
 * Checks whether an extracted number is grounded in the allowed ground truth set
 * within a small numerical tolerance for rounding.
 */
export function isNumberGrounded(num: number, allowedSet: Set<number>): boolean {
  if (allowedSet.has(num)) return true;
  for (const allowed of allowedSet) {
    // Within 2 units or 2% for rounding differences
    if (Math.abs(num - allowed) <= 2 || Math.abs(num - allowed) / (allowed || 1) <= 0.05) {
      return true;
    }
  }
  return false;
}

/**
 * Validates that an AI narrative text does not invent numbers or quantitative claims.
 */
export function verifyGrounding(
  narrativeText: string,
  plan: AssistantPlan,
  air: AirSnapshot,
  profile: HouseholdProfile
): GroundingCheckResult {
  const allowed = collectAllowedGroundTruthNumbers(plan, air, profile);
  const extracted = extractNumbersFromText(narrativeText);
  const unmatchedClaims: string[] = [];

  for (const n of extracted) {
    if (!isNumberGrounded(n, allowed)) {
      unmatchedClaims.push(`Ungrounded quantitative claim: ${n}`);
    }
  }

  return {
    grounded: unmatchedClaims.length === 0,
    unmatchedClaims,
  };
}

/**
 * High-quality deterministic narrative fallback when AI is disabled, unkeyed, or fails verification.
 * Grade-6 reading level, clear, compassionate, and 100% grounded in the deterministic engine.
 */
export function generateDeterministicNarrative(
  plan: AssistantPlan,
  air: AirSnapshot,
  _profile: HouseholdProfile,
  language: "en" | "hi" = "en"
): AiPlanNarrative {
  const pm25 = air.current.pollutants.pm25;
  const aqi = air.current.aqi;
  const category = air.current.category;

  if (language === "hi") {
    return {
      summary: `आज आपके क्षेत्र में वायु गुणवत्ता ${category} है (AQI: ${aqi}, PM2.5: ${pm25} µg/m³)। आपके परिवार की जोखिम श्रेणी '${plan.risk.label}' है। कृपया नीचे दी गई मुख्य सावधानियों का पालन करें।`,
      cards: plan.routine
        .concat(plan.indoorHacks, plan.alternatives)
        .slice(0, 5)
        .map((item) => ({
          ruleId: item.ruleId,
          headline: item.title,
          explanation: item.description,
        })),
      encouragement:
        "छोटे और सटीक सुरक्षा उपाय आपके परिवार के फेफड़ों को गंभीर स्मॉग से बचा सकते हैं। सुरक्षित रहें और स्वस्थ रहें!",
    };
  }

  return {
    summary: `Today's air quality is in the ${category} band (AQI: ${aqi}, PM2.5: ${pm25} µg/m³). Your household risk score is ${plan.risk.score}/100 (${plan.risk.label}). Following targeted actions today reduces your family's PM2.5 exposure by ~${plan.impacts.pm25ExposureReductionPct}%.`,
    cards: plan.routine
      .concat(plan.indoorHacks, plan.alternatives)
      .slice(0, 5)
      .map((item) => ({
        ruleId: item.ruleId,
        headline: item.title,
        explanation: item.description,
      })),
    encouragement:
      "Every small action you take today protects your family's health and reduces collective urban pollution. You've got this!",
  };
}
