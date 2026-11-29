import { IMPACT_FACTORS } from "./factors.js";
import { calculateDailyInhaledDose } from "./exposure.js";
import type { HouseholdProfile, AirSnapshot, ImpactSummary } from "../types.js";

export interface CommuteSavings {
  avoidedCo2eKgPerWeek: number;
  avoidedNoxGramsPerWeek: number;
  avoidedPmGramsPerWeek: number;
  equivalentDrivingKm: number;
}

/**
 * Calculates weekly greenhouse gas and criterion pollutant savings from switching
 * private transport (car / two-wheeler) to public transit (metro) or WFH.
 */
export function calculateCommuteSavings(
  fromMode: string,
  toMode: string,
  kmOneWay: number,
  daysPerWeek: number
): CommuteSavings {
  if (kmOneWay <= 0 || daysPerWeek <= 0) {
    return {
      avoidedCo2eKgPerWeek: 0,
      avoidedNoxGramsPerWeek: 0,
      avoidedPmGramsPerWeek: 0,
      equivalentDrivingKm: 0,
    };
  }

  const weeklyKm = kmOneWay * 2 * daysPerWeek;

  // Emission factor lookups (kg CO2e / km)
  let co2From = IMPACT_FACTORS.co2ePerKmTwoWheeler.value;
  let noxFrom = IMPACT_FACTORS.noxGramsPerKmTwoWheeler.value;
  let pmFrom = IMPACT_FACTORS.pmGramsPerKmTwoWheeler.value;

  if (fromMode === "car") {
    co2From = IMPACT_FACTORS.co2ePerKmCarPetrol.value;
    noxFrom = IMPACT_FACTORS.noxGramsPerKmCarPetrol.value;
    pmFrom = IMPACT_FACTORS.pmGramsPerKmCarPetrol.value;
  }

  let co2To = 0;
  let noxTo = 0;
  let pmTo = 0;

  if (toMode === "metro") {
    co2To = IMPACT_FACTORS.co2ePerKmMetroPassenger.value;
    noxTo = IMPACT_FACTORS.noxGramsPerKmMetroPassenger.value;
    pmTo = IMPACT_FACTORS.pmGramsPerKmMetroPassenger.value;
  } else if (toMode === "bus") {
    co2To = IMPACT_FACTORS.co2ePerKmBusPassenger.value;
    noxTo = 0.08;
    pmTo = 0.005;
  } else if (toMode === "wfh" || toMode === "walk" || toMode === "cycle") {
    co2To = 0;
    noxTo = 0;
    pmTo = 0;
  }

  const avoidedCo2e = Math.max(0, weeklyKm * (co2From - co2To));
  const avoidedNox = Math.max(0, weeklyKm * (noxFrom - noxTo));
  const avoidedPm = Math.max(0, weeklyKm * (pmFrom - pmTo));

  const carFactor = IMPACT_FACTORS.co2ePerKmCarPetrol.value;
  const equivalentDrivingKm = Math.round(avoidedCo2e / carFactor);

  return {
    avoidedCo2eKgPerWeek: Math.round(avoidedCo2e * 10) / 10,
    avoidedNoxGramsPerWeek: Math.round(avoidedNox * 10) / 10,
    avoidedPmGramsPerWeek: Math.round(avoidedPm * 10) / 10,
    equivalentDrivingKm,
  };
}

/**
 * Client and server shared What-If simulator engine.
 * Computes instant response to sliders:
 * - metroDaysPerWeek
 * - purifierHoursPerDay
 * - heatingFuelSwap
 */
export function simulateImpactWhatIf(
  profile: HouseholdProfile,
  air: AirSnapshot,
  controls: {
    metroDaysPerWeek: number;
    purifierHoursPerDay: number;
    heatingFuelSwap: boolean;
  }
): ImpactSummary {
  const cOut = air.current.pollutants.pm25;
  const roomVolume = profile.home.bedroomAreaM2 * profile.home.ceilingM;
  const purifierCadr = profile.home.purifier?.cadrM3h ?? 200;

  // 1. Commute savings
  let commuteSavings: CommuteSavings = {
    avoidedCo2eKgPerWeek: 0,
    avoidedNoxGramsPerWeek: 0,
    avoidedPmGramsPerWeek: 0,
    equivalentDrivingKm: 0,
  };

  if (profile.commute.mode === "car" || profile.commute.mode === "two-wheeler") {
    commuteSavings = calculateCommuteSavings(
      profile.commute.mode,
      "metro",
      profile.commute.kmOneWay,
      controls.metroDaysPerWeek
    );
  }

  // 2. Heating fuel swap savings (avoid coal/wood emissions)
  let heatingCo2e = 0;
  let heatingNox = 0;
  let heatingPm = 0;
  if (
    controls.heatingFuelSwap &&
    (profile.heating.mode === "coal-or-wood" || profile.heating.mode === "kerosene")
  ) {
    // Avoided unvented biomass heating: ~14 kg CO2e / week, ~30g NOx, ~120g toxic PM
    heatingCo2e = 14.5;
    heatingNox = 32.0;
    heatingPm = 125.0;
  }

  const totalAvoidedCo2e =
    Math.round((commuteSavings.avoidedCo2eKgPerWeek + heatingCo2e) * 10) / 10;
  const totalAvoidedNox =
    Math.round((commuteSavings.avoidedNoxGramsPerWeek + heatingNox) * 10) / 10;
  const totalAvoidedPm = Math.round((commuteSavings.avoidedPmGramsPerWeek + heatingPm) * 10) / 10;

  // 3. Exposure reduction calculation
  const effectiveCadr = (purifierCadr * Math.min(24, controls.purifierHoursPerDay)) / 24;
  const dose = calculateDailyInhaledDose(
    cOut,
    effectiveCadr,
    roomVolume,
    controls.metroDaysPerWeek > 0 ? "metro" : profile.commute.mode,
    profile.commute.kmOneWay
  );

  const formulas = [
    "C_in = (P · a · C_out) / (a + k + CADR/V) [Nazaroff 2004]",
    "Dose (µg) = Σ (Concentration_i × Hours_i × InhalationRate_i) [US EPA Exposure Handbook]",
    "ΔEmissions = WeeklyKm × (Factor_mode - Factor_metro) [ARAI / DESNZ 2023]",
  ];

  const plainLanguageExplanation =
    `By implementing these choices, your household breathes ~${dose.reductionPct}% less PM2.5 daily ` +
    `and prevents ~${totalAvoidedCo2e} kg of CO₂e emissions weekly ` +
    `(equivalent to avoiding ~${commuteSavings.equivalentDrivingKm} km of driving).`;

  return {
    pm25ExposureReductionPct: dose.reductionPct,
    avoidedCo2eKgPerWeek: totalAvoidedCo2e,
    avoidedNoxGramsPerWeek: totalAvoidedNox,
    avoidedPmGramsPerWeek: totalAvoidedPm,
    plainLanguageExplanation,
    formulas,
  };
}
