import type { ActionItem, AirSnapshot, HouseholdProfile } from "../types.js";

/**
 * Generates low-emission daily routines tailored to location & household profile (P1).
 * Rules 1, 3, 4, 7:
 * - N95/FFP2 protective masking for adults in Poor+ conditions (with child safety distinction).
 * - Shifting morning outdoor exercise away from inversion smog peaks to afternoon or indoors.
 * - Protecting school-age children and toddlers during high-smog mornings.
 * - Timed short purge-ventilation during the daily cleanest window.
 */
export function generateDailyRoutine(
  air: AirSnapshot,
  profile: HouseholdProfile
): ActionItem[] {
  const items: ActionItem[] = [];
  const pm25 = air.current.pollutants.pm25;
  const isPoorPlus = pm25 > 90 || air.current.category.toLowerCase().includes("poor") || air.current.category.toLowerCase().includes("severe");
  const isSevere = pm25 > 250;

  // 1. Certified Respirator Masking (Rule 7)
  if (isPoorPlus) {
    const hasYoungKids = profile.members.under5 > 0;
    const triggers = [
      `Ambient PM2.5: ${pm25} µg/m³ (${air.current.category})`,
      "Outdoor transit or errands planned",
    ];

    if (hasYoungKids) {
      triggers.push(`Household includes ${profile.members.under5} child(ren) under 5 years`);
      items.push({
        ruleId: "routine-n95-masking-family",
        pillar: "P1",
        title: "Adult N95/FFP2 Masking & Infant Outdoor Shielding",
        description:
          "Adults must wear a certified, well-fitted N95 or FFP2 respirator mask for all outdoor exposure (cloth and surgical masks do not seal against fine PM2.5 particles). Note for children under 5: commercial respirators are not medically certified for toddlers due to breathing resistance; protect young children by keeping them inside a clean indoor room rather than masking.",
        triggers,
        priority: "critical",
        effort: "low",
        costBand: "low",
        impactRef: "exposure-mask-filtration",
        timing: "Before stepping outdoors",
      });
    } else {
      items.push({
        ruleId: "routine-n95-masking-adults",
        pillar: "P1",
        title: "Wear a Certified N95 / FFP2 Respirator Outdoors",
        description:
          "Ambient fine particulate concentrations exceed safety thresholds. Don a tight-sealing N95 or FFP2 respirator with headband straps before entering the street or transit concourses to filter out at least 95% of fine combustion soot.",
        triggers,
        priority: "high",
        effort: "low",
        costBand: "low",
        impactRef: "exposure-mask-filtration",
        timing: "Outdoors",
      });
    }
  }

  // 2. Exercise Rescheduling (Rule 3 & 4)
  if (profile.habits.outdoorExercise === "morning") {
    items.push({
      ruleId: "routine-shift-exercise",
      pillar: "P1",
      title: "Reschedule Morning Workout to Afternoon or Indoor Routine",
      description:
        "Winter meteorological inversions cause cold air to pool near the ground overnight, trapping dense vehicle exhaust and smoke between 06:00 and 10:00 AM. Strenuous aerobic exercise in this cold smog multiplies inhaled toxic particulate dose by 4× to 8×. Shift high-intensity cardio to a filtered indoor space or briskly walk during the warmer mid-afternoon hours.",
      triggers: [
        "User engages in morning outdoor exercise",
        "Morning temperature inversion traps ground-level pollution",
      ],
      priority: isSevere ? "critical" : "high",
      effort: "low",
      costBand: "free",
      impactRef: "exposure-exercise-shift",
      timing: "06:00 - 09:30 AM",
    });
  }

  // 3. School and Play Protection for Children (Rule 7)
  if (profile.members.under5 > 0 || profile.members.age6to17 > 0) {
    const totalKids = profile.members.under5 + profile.members.age6to17;
    items.push({
      ruleId: "routine-child-recess-protection",
      pillar: "P1",
      title: "Limit Children's Outdoor Recess & Morning Play",
      description: `Children breathe 50% more air per kilogram of body weight than adults and their developing alveolar tissue is particularly susceptible to ozone and soot damage. Ensure your ${totalKids} child(ren) do not participate in vigorous outdoor sports, physical education, or open playground games during high smog mornings.`,
      triggers: [
        `${totalKids} child(ren) in household`,
        `Smog intensity: ${air.current.category}`,
      ],
      priority: isPoorPlus ? "critical" : "high",
      effort: "low",
      costBand: "free",
      impactRef: "exposure-child-protection",
      timing: "School / morning hours",
    });
  }

  // 4. Timed Purge Ventilation (Rule 4)
  if (isSevere) {
    items.push({
      ruleId: "routine-ventilation-severe",
      pillar: "P1",
      title: "Do Not Open Windows: Ventilate via Kitchen Exhaust Only",
      description:
        "On Severe smog days, opening exterior windows floods living spaces with toxic PM2.5 that takes hours for purifiers to clear. Keep all windows shut. Perform necessary air exchange solely by turning on the kitchen mechanical exhaust fan while boiling water or cooking.",
      triggers: [`Severe ambient PM2.5: ${pm25} µg/m³`, "Outdoor air far exceeds indoor levels"],
      priority: "high",
      effort: "low",
      costBand: "free",
      impactRef: "exposure-ventilation-lockdown",
      timing: "All day",
    });
  } else {
    items.push({
      ruleId: "routine-ventilation-clean-window",
      pillar: "P1",
      title: "Conduct 15-Minute Purge Ventilation in Cleanest Window",
      description:
        "Open opposing windows for a brief 10–15 minute flush during the cleanest mid-afternoon window (between 13:00 and 15:30) to vent accumulated indoor carbon dioxide (CO₂) and cooking VOCs, then seal the room and power the purifier to high.",
      triggers: [
        `Moderate outdoor PM2.5 (${pm25} µg/m³)`,
        "Need for fresh oxygen and CO₂ purge",
      ],
      priority: "medium",
      effort: "low",
      costBand: "free",
      impactRef: "exposure-timed-purge",
      timing: "Mid-afternoon (13:00 - 15:30)",
    });
  }

  return items;
}
