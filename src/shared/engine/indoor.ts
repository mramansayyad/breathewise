import type { ActionItem, AirSnapshot, HouseholdProfile } from "../types.js";

/**
 * Generates indoor air quality recommendations, hacks, and purifier sizing (P2).
 * Rules 4, 6, 9, 11:
 * - Purifier ACH = CADR ÷ room volume (V = area * ceilingM). Target >= 4-5 ACH.
 * - DIY Corsi-Rosenthal style box-fan air cleaner guidance when no commercial unit exists.
 * - Wet mopping vs dry sweeping to stop dust resuspension.
 * - Eliminating indoor source pollution (incense, mosquito coils, indoor smoking).
 * - Myth-busting (e.g. houseplants don't clean air, Cummings & Waring 2020).
 */
export function generateIndoorHacks(
  air: AirSnapshot,
  profile: HouseholdProfile
): ActionItem[] {
  const items: ActionItem[] = [];
  const roomVolume = profile.home.bedroomAreaM2 * profile.home.ceilingM;
  const pm25 = air.current.pollutants.pm25;
  const isSmogDay = pm25 > 60; // Moderate or worse

  // 1. Purifier or DIY Box-Fan Optimization (Rule 6)
  if (profile.home.purifier && profile.home.purifier.cadrM3h > 0) {
    const cadr = profile.home.purifier.cadrM3h;
    const ach = Math.round((cadr / roomVolume) * 10) / 10;
    const triggers = [
      `Purifier CADR: ${cadr} m³/h`,
      `Bedroom volume: ${roomVolume} m³ (${profile.home.bedroomAreaM2} m² × ${profile.home.ceilingM} m)`,
      `Air Changes per Hour (ACH): ${ach}`,
    ];

    if (ach >= 4.5) {
      items.push({
        ruleId: "indoor-purifier-optimal",
        pillar: "P2",
        title: "Maintain Overnight 'Clean Room' Sanctuary",
        description: `Your bedroom purifier achieves ${ach} Air Changes per Hour (ACH), surpassing the recommended target of 4.0–5.0 ACH. Keep the bedroom door and windows tightly shut 60 minutes before bedtime and run the purifier continuously on medium/high to maintain an indoor PM2.5 refuge < 15 µg/m³.`,
        triggers,
        priority: "high",
        effort: "low",
        costBand: "free",
        impactRef: "exposure-purifier-optimal",
        timing: "Nightly / Continuous",
      });
    } else {
      items.push({
        ruleId: "indoor-purifier-undersized",
        pillar: "P2",
        title: `Boost Air Changes per Hour (Currently ${ach} ACH)`,
        description: `Your purifier provides ${ach} ACH in this room, which is below the medical target of 4.0–5.0 ACH needed during winter smog. To maximize filtration: (1) position the unit centrally away from walls, (2) run on highest fan speed overnight, and (3) keep interior doors strictly closed to reduce effective volume.`,
        triggers: [...triggers, "Current ACH < 4.0 target"],
        priority: "high",
        effort: "low",
        costBand: "free",
        impactRef: "exposure-purifier-boost",
        timing: "Immediate",
      });
    }
  } else {
    // No commercial purifier -> DIY Box Fan + Filter
    items.push({
      ruleId: "indoor-diy-box-fan",
      pillar: "P2",
      title: "Assemble a DIY Box-Fan Air Filter (Corsi-Rosenthal Method)",
      description:
        "Without an electric purifier, construct a DIY Corsi-Rosenthal box fan air cleaner: tape a high-efficiency HVAC filter (MERV 13 or HEPA rated) tightly to the back intake of a standard square box fan with an airtight duct tape seal. This delivers high clean air delivery (CADR 180–300 m³/h) at a fraction of commercial cost. (Safety note: ensure fan motor runs cool and never operate unmonitored).",
      triggers: ["No commercial air purifier reported", `High outdoor PM2.5: ${pm25} µg/m³`],
      priority: "high",
      effort: "medium",
      costBand: "low",
      impactRef: "exposure-diy-cadr",
      timing: "Daytime setup",
    });
  }

  // 2. Door and Window Infiltration Defense (Rule 6)
  if (isSmogDay) {
    items.push({
      ruleId: "indoor-seal-infiltration",
      pillar: "P2",
      title: "Block Micro-Infiltration Around Doors and Window Gaps",
      description:
        "Outdoor PM2.5 penetrates residential window frames and door undersides via natural pressure differences. Place a rolled damp towel or foam door snake across the bottom of exterior doors, and apply weatherstripping tape along sliding window gaps. This cuts passive infiltration by up to 40%.",
      triggers: [
        `Ambient PM2.5 is ${pm25} µg/m³`,
        profile.home.windowsSealable ? "Windows sealable" : "High infiltration risk",
      ],
      priority: "medium",
      effort: "low",
      costBand: "free",
      impactRef: "exposure-gap-seal",
      timing: "Evening",
    });
  }

  // 3. Wet Mopping Over Dry Sweeping
  items.push({
    ruleId: "indoor-wet-mopping",
    pillar: "P2",
    title: "Switch to Microfiber Wet Mopping (Avoid Dry Sweeping)",
    description:
      "Dry broom sweeping violently resuspends fine settled particulate matter and toxic chemical soot into your indoor breathing zone for 2–4 hours. Use a damp microfiber mop with plain water to trap and permanently remove settled particles without resuspension.",
    triggers: ["Daily household indoor dust management", `Smog level: ${air.current.category}`],
    priority: "medium",
    effort: "low",
    costBand: "free",
    impactRef: "exposure-dust-resuspension",
    timing: "Daily morning",
  });

  // 4. Eliminate Toxic Indoor Combustion (Incense & Mosquito Coils) (Rule 9)
  if (profile.habits.incenseOrCoils) {
    items.push({
      ruleId: "indoor-skip-incense-coils",
      pillar: "P2",
      title: "Replace Incense & Mosquito Coils with Electrical / Physical Defenses",
      description:
        "Burning a single mosquito coil produces PM2.5 emissions equivalent to smoking roughly 75 to 100 cigarettes, releasing toxic polycyclic aromatic hydrocarbons (PAHs) into closed rooms. On smog days, switch to liquid electrical mosquito vaporizers or physical bed nets, and substitute incense sticks with LED diyas or essential oils.",
      triggers: ["Household burns incense or mosquito coils regularly", "Severe outdoor smog"],
      priority: "critical",
      effort: "low",
      costBand: "free",
      impactRef: "exposure-incense-swap",
      timing: "Immediate",
    });
  }

  // 5. Scientific Myth-Buster: Houseplants (Rule 11)
  items.push({
    ruleId: "indoor-myth-houseplants",
    pillar: "P2",
    title: "Myth Buster: Houseplants Do Not Meaningfully Filter Smog",
    description:
      "A common urban myth claims that indoor plants (like snake plants or peace lilies) clean polluted room air. Rigorous scientific review (Cummings & Waring 2020) demonstrated that typical indoor air exchange rates dilute any plant VOC absorption by a factor of 100 to 1,000. Plants do not filter fine particulates (PM2.5); rely on mechanical HEPA/MERV filtration instead.",
    triggers: ["Scientific evidence check (Cummings & Waring 2020 citation)"],
    priority: "low",
    effort: "low",
    costBand: "free",
    impactRef: "exposure-myth-plant",
    timing: "FYI",
  });

  return items;
}
