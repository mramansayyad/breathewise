import { IMPACT_FACTORS } from "./factors.js";

export interface IndoorConcentrationParams {
  cOut: number; // Outdoor PM2.5 in µg/m³
  cadrM3h?: number; // Purifier CADR in m³/h
  roomVolumeM3: number; // Room volume in m³
  windowsOpen?: boolean; // Whether windows are open or closed
}

/**
 * Calculates indoor steady-state particulate concentration C_in using the standard
 * aerosol mass-balance equation:
 *   C_in = (P * a * C_out) / (a + k + CADR / V)
 *
 * Where:
 * - P = particulate penetration factor through building envelope
 * - a = residential air exchange rate (h^-1)
 * - k = natural aerosol deposition rate to indoor surfaces (h^-1)
 * - CADR = Clean Air Delivery Rate (m³/h)
 * - V = room volume (m³)
 * - C_out = ambient outdoor PM2.5 concentration (µg/m³)
 */
export function calculateSteadyStateIndoorConcentration(
  params: IndoorConcentrationParams
): number {
  const { cOut, cadrM3h = 0, roomVolumeM3, windowsOpen = false } = params;

  if (roomVolumeM3 <= 0 || cOut <= 0) {
    return 0;
  }

  const P = windowsOpen
    ? IMPACT_FACTORS.pm25PenetrationFactorOpen.value
    : IMPACT_FACTORS.pm25PenetrationFactorClosed.value;

  const a = windowsOpen
    ? IMPACT_FACTORS.airExchangeRateOpen.value
    : IMPACT_FACTORS.airExchangeRateClosed.value;

  const k = IMPACT_FACTORS.pm25DepositionRate.value;
  const filtrationRate = cadrM3h / roomVolumeM3; // CADR / V (h^-1)

  const denominator = a + k + filtrationRate;
  if (denominator <= 0) return cOut;

  const cIn = (P * a * cOut) / denominator;
  return Math.max(0, Math.round(cIn * 10) / 10);
}

/**
 * Calculates percentage reduction in indoor PM2.5 exposure achieved by operating
 * a filtration device with CADR compared to unmitigated infiltration.
 */
export function calculateIndoorExposureReductionPct(
  cOut: number,
  cadrM3h: number,
  roomVolumeM3: number
): number {
  if (cOut <= 0 || roomVolumeM3 <= 0 || cadrM3h <= 0) {
    return 0;
  }

  const baselineCIn = calculateSteadyStateIndoorConcentration({
    cOut,
    cadrM3h: 0,
    roomVolumeM3,
    windowsOpen: false,
  });

  const purifiedCIn = calculateSteadyStateIndoorConcentration({
    cOut,
    cadrM3h,
    roomVolumeM3,
    windowsOpen: false,
  });

  if (baselineCIn <= 0) return 0;
  const reduction = ((baselineCIn - purifiedCIn) / baselineCIn) * 100;
  return Math.min(100, Math.max(0, Math.round(reduction * 10) / 10));
}

/**
 * Micro-environment daily inhaled-dose proxy:
 * Dose (µg) = Σ (Concentration_i * Hours_i * InhalationRate_i)
 */
export function calculateDailyInhaledDose(
  cOut: number,
  purifierCadr: number,
  bedroomVolume: number,
  commuteMode: string,
  commuteKm: number
): { unmitigatedDoseUg: number; mitigatedDoseUg: number; reductionPct: number } {
  const restingRate = IMPACT_FACTORS.adultRestingBreathingRate.value;
  const activeRate = IMPACT_FACTORS.adultActiveBreathingRate.value;

  // Unmitigated scenario: windows leaky, no purifier, high commute exposure
  const unpurifiedIndoor = calculateSteadyStateIndoorConcentration({
    cOut,
    cadrM3h: 0,
    roomVolumeM3: bedroomVolume,
    windowsOpen: false,
  });

  // Commute outdoor ratio: two-wheeler = 1.3x ambient, car with open windows = 1.1x, metro = 0.4x
  let commuteRatio = 1.2;
  if (commuteMode === "two-wheeler") commuteRatio = 1.4;
  else if (commuteMode === "metro") commuteRatio = 0.4;
  else if (commuteMode === "car") commuteRatio = 0.8;
  else if (commuteMode === "wfh") commuteRatio = 0.6;

  const commuteHours = Math.min(2.5, Math.max(0.5, (commuteKm * 2) / 25)); // ~25 km/h urban speed
  const sleepHours = 8;
  const dayIndoorHours = 14 - commuteHours;

  const unmitigatedDose =
    unpurifiedIndoor * sleepHours * restingRate +
    unpurifiedIndoor * dayIndoorHours * restingRate +
    cOut * commuteRatio * commuteHours * activeRate;

  // Mitigated scenario: purified bedroom, N95 on commute (95% reduction), sealed gaps
  const purifiedIndoor = calculateSteadyStateIndoorConcentration({
    cOut,
    cadrM3h: purifierCadr > 0 ? purifierCadr : 180, // DIY box fan equivalent if 0
    roomVolumeM3: bedroomVolume,
    windowsOpen: false,
  });

  const mitigatedCommuteExposure = (cOut * commuteRatio) * 0.05; // N95 mask filters 95%
  const mitigatedDose =
    purifiedIndoor * sleepHours * restingRate +
    unpurifiedIndoor * 0.8 * dayIndoorHours * restingRate +
    mitigatedCommuteExposure * commuteHours * activeRate;

  const reductionPct = Math.round(
    ((unmitigatedDose - mitigatedDose) / unmitigatedDose) * 100
  );

  return {
    unmitigatedDoseUg: Math.round(unmitigatedDose),
    mitigatedDoseUg: Math.round(mitigatedDose),
    reductionPct: Math.min(99, Math.max(0, reductionPct)),
  };
}
