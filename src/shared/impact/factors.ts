export interface ScientificFactor {
  value: number;
  unit: string;
  source: string;
  year: number;
  assumption?: boolean;
}

/**
 * Verified scientific factors for exposure physics and transport/household emissions.
 * Sources:
 * - ARAI (Automotive Research Association of India) & ICCT (International Council on Clean Transportation):
 *   Emission factors for Indian vehicular fleet (two-wheelers, cars, buses).
 * - UK DESNZ / Defra: Greenhouse Gas Conversion Factors for Company Reporting (Passenger Transport).
 * - Indoor Air Quality Aerosol Physics Literature (Nazaroff 2004, Chen & Zhao 2011).
 */
export const IMPACT_FACTORS = {
  // Indoor aerosol mass-balance factors for PM2.5
  pm25PenetrationFactorClosed: {
    value: 0.8,
    unit: "dimensionless",
    source: "Nazaroff WW (2004) Indoor Particle Dynamics; Chen & Zhao (2011)",
    year: 2011,
  },
  pm25PenetrationFactorOpen: {
    value: 1.0,
    unit: "dimensionless",
    source: "Nazaroff WW (2004) Indoor Particle Dynamics",
    year: 2004,
  },
  pm25DepositionRate: {
    value: 0.2,
    unit: "h^-1",
    source: "Thatcher & Layton (1995); Nazaroff (2004) - typical residential loss rate",
    year: 2004,
  },
  airExchangeRateClosed: {
    value: 0.5,
    unit: "h^-1",
    source: "ASHRAE Standard 62.2 / typical urban residential closed windows",
    year: 2019,
  },
  airExchangeRateOpen: {
    value: 2.5,
    unit: "h^-1",
    source: "Wallace et al. (2002) - natural ventilation with open windows",
    year: 2002,
  },

  // Inhaled air volume proxies
  adultRestingBreathingRate: {
    value: 0.45,
    unit: "m^3/h",
    source: "US EPA Exposure Factors Handbook (Table 6-1, resting/sleep)",
    year: 2011,
  },
  adultActiveBreathingRate: {
    value: 1.5,
    unit: "m^3/h",
    source: "US EPA Exposure Factors Handbook (light-to-moderate exercise)",
    year: 2011,
  },
  childBreathingRateNormalized: {
    value: 0.6,
    unit: "m^3/h/kg_adj",
    source: "WHO Air Quality Guidelines - Children respiratory intake ratio",
    year: 2021,
  },

  // Transport Emissions Factors per passenger-km (Indian Urban Driving Cycle / DESNZ)
  co2ePerKmCarPetrol: {
    value: 0.17, // 170 g CO2e / km
    unit: "kg CO2e / km",
    source: "ARAI / ICCT India Passenger Vehicle Emission Factors & DESNZ 2023",
    year: 2023,
  },
  noxGramsPerKmCarPetrol: {
    value: 0.35,
    unit: "g NOx / km",
    source: "ICCT Bharat Stage VI Real-World Driving Study",
    year: 2022,
  },
  pmGramsPerKmCarPetrol: {
    value: 0.015,
    unit: "g PM / km",
    source: "ICCT Bharat Stage VI Tailpipe & Brake Wear Factors",
    year: 2022,
  },

  co2ePerKmTwoWheeler: {
    value: 0.042, // 42 g CO2e / km
    unit: "kg CO2e / km",
    source: "ARAI Fuel Economy & Emission Database for 100-150cc motorcycles",
    year: 2022,
  },
  noxGramsPerKmTwoWheeler: {
    value: 0.25,
    unit: "g NOx / km",
    source: "ARAI / ICCT Two-Wheeler Real-World Emissions",
    year: 2022,
  },
  pmGramsPerKmTwoWheeler: {
    value: 0.018,
    unit: "g PM / km",
    source: "ARAI / ICCT Two-Wheeler Real-World Emissions",
    year: 2022,
  },

  co2ePerKmMetroPassenger: {
    value: 0.022, // 22 g CO2e / pass-km
    unit: "kg CO2e / pass-km",
    source: "Delhi Metro Rail Corporation (DMRC) Carbon Accounting Report & DESNZ 2023",
    year: 2023,
  },
  noxGramsPerKmMetroPassenger: {
    value: 0.02,
    unit: "g NOx / pass-km",
    source: "DMRC Grid-Powered Emission Allocation Factor",
    year: 2023,
  },
  pmGramsPerKmMetroPassenger: {
    value: 0.001,
    unit: "g PM / pass-km",
    source: "DMRC Environmental Performance Index",
    year: 2023,
  },

  co2ePerKmBusPassenger: {
    value: 0.055, // 55 g CO2e / pass-km
    unit: "kg CO2e / pass-km",
    source: "DTC (Delhi Transport Corp) CNG Fleet Benchmark & DESNZ",
    year: 2023,
  },

  // Indoor Sources
  mosquitoCoilPm25Equivalence: {
    value: 85,
    unit: "cigarettes equivalent PM2.5 per coil",
    source: "Liu et al. (2003) Environmental Health Perspectives; indoor aerosol emissions study",
    year: 2003,
  },
  incenseStickPm25EmissionRate: {
    value: 45,
    unit: "mg PM2.5 / hour",
    source: "See & Balasubramanian (2007) Characterization of aerosol particles from incense",
    year: 2007,
  },
} satisfies Record<string, ScientificFactor>;
