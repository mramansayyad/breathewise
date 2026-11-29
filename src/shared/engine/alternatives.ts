import type { ActionItem, AirSnapshot, HouseholdProfile } from "../types.js";

/**
 * Generates sustainable choices and low-emission equipment swaps (P3).
 * Rules 8, 9, 10:
 * - Transport mode shifts (car/two-wheeler -> metro, carpool, WFH).
 * - Cabin air recirculation & filter checks for vehicle drivers.
 * - Cooking & heating clean energy swaps (biomass/kerosene -> induction, LPG/PNG).
 * - Community pollution prevention (reporting biomass burning, neighborhood carpools).
 */
export function generateSustainableAlternatives(
  air: AirSnapshot,
  profile: HouseholdProfile
): ActionItem[] {
  const items: ActionItem[] = [];
  const pm25 = air.current.pollutants.pm25;
  const isSevere = pm25 > 250;
  const isPoorPlus = pm25 > 90;

  // 1. Commute Transit & WFH Swaps (Rule 8)
  if (profile.commute.mode === "car") {
    if (profile.commute.canWfh && isSevere) {
      items.push({
        ruleId: "alt-commute-wfh",
        pillar: "P3",
        title: "Exercise Severe-Smog Work-From-Home (WFH) Option",
        description: `Your city's air quality is in the Severe band (${air.current.aqi} NAQI). Working from home eliminates your ${profile.commute.kmOneWay * 2} km daily round-trip driving exposure, completely avoids sitting in idling traffic emissions, and removes ~4.2 kg CO₂e from urban skies today.`,
        triggers: [
          `Severe smog (PM2.5: ${pm25} µg/m³)`,
          "Commuter drives car daily",
          "WFH flexibility indicated",
        ],
        priority: "critical",
        effort: "low",
        costBand: "free",
        impactRef: "emissions-car-to-wfh",
        timing: "Workdays",
      });
    } else {
      items.push({
        ruleId: "alt-commute-metro",
        pillar: "P3",
        title: "Shift Car Commute to Metro or Electric Bus Transit",
        description: `Shifting your ${profile.commute.kmOneWay} km commute from a personal car to the electric metro rail reduces your travel emissions by ~87% (saving ~18 kg CO₂e and 45 g NOx weekly) while providing filtered underground or climate-controlled transit.`,
        triggers: [
          `Car commute: ${profile.commute.kmOneWay} km, ${profile.commute.daysPerWeek} days/week`,
          `Ambient AQI: ${air.current.aqi}`,
        ],
        priority: "high",
        effort: "medium",
        costBand: "low",
        impactRef: "emissions-car-to-metro",
        timing: "Morning departure",
      });

      items.push({
        ruleId: "alt-car-recirculation",
        pillar: "P3",
        title: "Engage AC Recirculation & Upgrade Cabin Air Filter",
        description:
          "When driving through congested corridors, never use fresh-air intake mode. Switch your climate control to internal air recirculation to prevent tailpipe exhaust and brake dust from directly entering the cabin. Check that your vehicle is equipped with an activated-carbon cabin filter.",
        triggers: ["Personal car commuting", "High traffic exhaust exposure"],
        priority: "medium",
        effort: "low",
        costBand: "low",
        impactRef: "exposure-car-cabin",
        timing: "While driving",
      });
    }
  } else if (profile.commute.mode === "two-wheeler") {
    items.push({
      ruleId: "alt-commute-twowheeler-transit",
      pillar: "P3",
      title: "Replace Two-Wheeler Commute with Metro on Severe Days",
      description: `Riding an open two-wheeler in ${air.current.category} air exposes your lungs to direct vehicle exhaust plumes and up to 3× higher micro-environment particulate concentrations than an enclosed carriage. Shift to the metro line or an express bus, or carpool with colleagues during peak winter smog.`,
      triggers: [
        `Two-wheeler commuter (${profile.commute.kmOneWay} km one-way)`,
        `Ambient PM2.5: ${pm25} µg/m³`,
      ],
      priority: isPoorPlus ? "critical" : "high",
      effort: "medium",
      costBand: "low",
      impactRef: "exposure-twowheeler-swap",
      timing: "Commute hours",
    });
  }

  // 2. Cooking and Heating Fuel Upgrades (Rule 9)
  if (profile.cooking.fuel === "biomass" || profile.cooking.fuel === "kerosene") {
    items.push({
      ruleId: "alt-clean-cooking",
      pillar: "P3",
      title: "Transition from Solid/Kerosene Cooking to Induction or LPG",
      description:
        "Burning unvented biomass or kerosene indoors generates extreme polycyclic hydrocarbons and soot concentrations > 1,000 µg/m³ right beside the cook. Switch to an electric magnetic induction cooktop or piped natural gas (PNG/LPG) and always operate a high-velocity exhaust fan during preparation.",
      triggers: [`Cooking fuel: ${profile.cooking.fuel}`, "Severe indoor source exposure"],
      priority: "critical",
      effort: "high",
      costBand: "moderate",
      impactRef: "exposure-clean-cooking",
      timing: "Cooking hours",
    });
  }

  // 3. Community Action & Burning Reporting (Rule 10)
  items.push({
    ruleId: "alt-community-report-burning",
    pillar: "P3",
    title: "Report Open Waste/Leaf Burning via Local Municipal App",
    description:
      "Open burning of municipal solid waste, plastic, and leaves releases toxic dioxins and heavy smoke plumes that account for up to 15–20% of localized winter ground pollution. If you observe open fires in your neighborhood, report the location with a photo through your municipal grievance app or the CPCB Sameer mobile portal.",
    triggers: ["Community pollution prevention", "Winter municipal waste burning mitigation"],
    priority: "medium",
    effort: "low",
    costBand: "free",
    impactRef: "community-zero-burning",
    timing: "Immediate when spotted",
  });

  return items;
}
