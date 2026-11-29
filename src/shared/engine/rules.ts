import type { PillarId } from "../types.js";

export interface DeclarativeRule {
  ruleId: string;
  name: string;
  pillar: PillarId;
  condition: string;
  action: string;
  rationale: string;
  citations: string[];
}

/**
 * Master Declarative Rule Table for BreatheWise (§5 Decision Engine).
 * Used for deterministic evaluation, UI "Why am I seeing this?" disclosures,
 * and README Traceability Matrix.
 */
export const DECLARATIVE_RULES: DeclarativeRule[] = [
  {
    ruleId: "rule-1-aqi-breakpoints",
    name: "Air Quality Categorization",
    pillar: "P4",
    condition: "Ambient PM2.5 concentration received from live provider or fixture",
    action:
      "Map to CPCB India NAQI (0-30 Good, 31-60 Satisfactory, 61-90 Moderate, 91-120 Poor, 121-250 Very Poor, >250 Severe) or US EPA 2024 breakpoints",
    rationale: "Ensures standardized, legally recognized local environmental health risk tiers",
    citations: [
      "CPCB National Air Quality Index (2014)",
      "US EPA PM2.5 National Ambient Air Quality Standards (2024)",
    ],
  },
  {
    ruleId: "rule-2-personal-risk",
    name: "Personalized Vulnerability & Exposure Scoring",
    pillar: "P4",
    condition:
      "Household profile includes under-5s, 65+, pregnancy, respiratory/heart conditions, or active transit",
    action:
      "Calculate calibrated composite risk score (0-100) and elevated exposure classification",
    rationale:
      "Biological vulnerability exponentially increases sensitivity to oxidative and systemic inflammation from PM2.5",
    citations: [
      "WHO Global Air Quality Guidelines (2021)",
      "Pope et al. (2002) Journal of the American Medical Association",
    ],
  },
  {
    ruleId: "rule-3-cleanest-window",
    name: "Timezone-Aware Cleanest Outdoor Window",
    pillar: "P1",
    condition: "Hourly forecast points between 06:00 and 21:00 local time",
    action:
      "Identify minimum PM2.5 contiguous >=60-minute window; flag morning inversion traps; recommend indoors if all hours Very Poor/Severe",
    rationale:
      "Winter nocturnal radiative cooling traps pollutants until boundary layer rises in afternoon sun",
    citations: [
      "Guttikunda & Gurjar (2012) Atmospheric Environment",
      "CPCB Winter Inversion Dispersion Models",
    ],
  },
  {
    ruleId: "rule-4-ventilation-purge",
    name: "Controlled Purge Ventilation",
    pillar: "P1",
    condition: "Outdoor AQI is Moderate or cleaner; on Severe days, exhaust-only ventilation",
    action:
      "Advise 10-15 min purge during cleanest window; strictly prohibit sealing any room where combustion heaters run",
    rationale:
      "Prevents indoor CO2/VOC buildup while minimizing total particulate mass infiltration",
    citations: ["ASHRAE Standard 62.2 (2019)", "Nazaroff WW (2004) Indoor Particle Dynamics"],
  },
  {
    ruleId: "rule-5-critical-safety-alerts",
    name: "Acute Safety & Poisoning Hazards",
    pillar: "P2",
    condition:
      "Combustion heating (wood/coal/kerosene) in closed rooms, or severe symptoms in respiratory patients",
    action:
      "Emit non-dismissible pinned emergency warnings for Carbon Monoxide asphyxiation and urgent medical escalation",
    rationale:
      "Carbon monoxide is an odorless killer; severe airway bronchospasm requires immediate medical care, not DIY delays",
    citations: [
      "US CDC Carbon Monoxide Poisoning Prevention",
      "Global Initiative for Asthma (GINA 2023)",
    ],
  },
  {
    ruleId: "rule-6-purifier-ach-sizing",
    name: "Filtration Air Exchange Rate & DIY Cleaners",
    pillar: "P2",
    condition: "Purifier CADR and room volume; or absence of commercial filtration unit",
    action:
      "Compute ACH = CADR ÷ V; target >= 4.0-5.0 ACH; provide Corsi-Rosenthal box fan instructions if no purifier",
    rationale:
      "Aerosol removal rate must exceed building envelope infiltration to establish a true PM2.5 refuge",
    citations: [
      "Corsi & Rosenthal (2020) DIY Air Cleaner Efficacy",
      "AHAM AC-1 Air Cleaner Test Standard",
    ],
  },
  {
    ruleId: "rule-7-respirator-masking",
    name: "Targeted N95/FFP2 Respiratory Protection",
    pillar: "P1",
    condition: "Outdoor exposure during Poor, Very Poor, or Severe air conditions",
    action:
      "Prescribe certified N95/FFP2 respirators for adults; keep infants/toddlers indoors (respirators not designed for young kids)",
    rationale:
      "Cloth and surgical masks have <30% sub-micron filtration efficiency, while N95 seals capture >=95% of fine soot",
    citations: [
      "NIOSH 42 CFR Part 84 Respirator Standards",
      "American Academy of Pediatrics Child Air Exposure Policy",
    ],
  },
  {
    ruleId: "rule-8-commute-mode-shift",
    name: "Low-Emission Commute & Cabin Shielding",
    pillar: "P3",
    condition: "Personal car driving or open two-wheeler commuting during winter smog",
    action:
      "Shift to electric metro/bus or WFH; engage vehicle AC recirculation and upgrade cabin filter",
    rationale:
      "Commuters in open traffic breathe up to 3x background concentrations; transit shifts dramatically cut urban fleet emissions",
    citations: [
      "ARAI India Vehicle Emission Factors",
      "DMRC Carbon Baseline Study",
      "ICCT Urban Commute Ratios (2022)",
    ],
  },
  {
    ruleId: "rule-9-indoor-source-elimination",
    name: "Elimination of Indoor Combustion Sources",
    pillar: "P2",
    condition: "Household uses incense sticks, mosquito coils, or unvented biomass cooking",
    action:
      "Substitute coils with liquid electric repellents/nets, incense with electric lights, and biomass with induction/LPG",
    rationale:
      "One mosquito coil generates PM2.5 equivalent to 75-100 cigarettes in an enclosed space",
    citations: [
      "Liu et al. (2003) Environmental Health Perspectives",
      "See & Balasubramanian (2007)",
    ],
  },
  {
    ruleId: "rule-10-community-mitigation",
    name: "Community Anti-Burning & Collective Action",
    pillar: "P3",
    condition: "Winter localized smog episodes and neighborhood waste management",
    action:
      "Report open leaf/trash burning through municipal apps; coordinate society carpools and advisories",
    rationale:
      "Local biomass and trash burning is a major source of acute toxic surface inversion plumes",
    citations: [
      "CPCB Sameer Guidelines",
      "IIT Kanpur Comprehensive Study on Air Pollution in Delhi (2016)",
    ],
  },
  {
    ruleId: "rule-11-evidence-myth-busters",
    name: "Scientific Verification of Common Smog Myths",
    pillar: "P2",
    condition:
      "Popular misconceptions regarding indoor plants cleaning air or morning exercise freshness",
    action:
      "Cite peer-reviewed evidence (Cummings & Waring 2020) refuting potted plant filtration claims",
    rationale:
      "Prevents false sense of security and directs user effort to proven mechanical filtration interventions",
    citations: [
      "Cummings BE & Waring MS (2020) Journal of Exposure Science & Environmental Epidemiology",
    ],
  },
];
