import { z } from "zod";

// --- Geographic and Pollutant Schemas ---

export const LocationSchema = z
  .object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    name: z.string().min(1).max(120),
    timezone: z.string().min(1).max(64),
  })
  .strict();

export const PollutantsSchema = z
  .object({
    pm25: z.number().min(0),
    pm10: z.number().min(0),
    no2: z.number().min(0).optional(),
    o3: z.number().min(0).optional(),
    so2: z.number().min(0).optional(),
    co: z.number().min(0).optional(),
  })
  .strict();

export const HourlyPointSchema = z
  .object({
    time: z.string().min(1),
    pm25: z.number().min(0),
    aqi: z.number().min(0),
  })
  .strict();

export const AirSnapshotSchema = z
  .object({
    location: LocationSchema,
    current: z
      .object({
        aqi: z.number().min(0),
        category: z.string().min(1),
        indexName: z.string().min(1),
        universalAqi: z.number().min(0).optional(),
        dominantPollutant: z.string().min(1),
        pollutants: PollutantsSchema,
      })
      .strict(),
    hourly: z.array(HourlyPointSchema).min(1),
    healthRecommendations: z.record(z.string(), z.string()).optional(),
    source: z.enum(["google", "open-meteo", "fixture"]),
    fetchedAt: z.string().min(1),
  })
  .strict();

// --- Household Profile Schemas ---

export const MembersSchema = z
  .object({
    under5: z.number().int().min(0).default(0),
    age6to17: z.number().int().min(0).default(0),
    adults: z.number().int().min(0).default(1),
    age65plus: z.number().int().min(0).default(0),
    pregnant: z.boolean().default(false),
  })
  .strict();

export const SensitivitiesSchema = z
  .object({
    respiratory: z.boolean().default(false),
    heart: z.boolean().default(false),
  })
  .strict();

export const CommuteModeSchema = z.enum([
  "car",
  "two-wheeler",
  "auto",
  "bus",
  "metro",
  "walk",
  "cycle",
  "wfh",
]);

export const CommuteSchema = z
  .object({
    mode: CommuteModeSchema.default("two-wheeler"),
    kmOneWay: z.number().min(0).max(300).default(8),
    daysPerWeek: z.number().int().min(0).max(7).default(5),
    canWfh: z.boolean().default(false),
  })
  .strict();

export const CookingFuelSchema = z.enum(["lpg", "png", "induction", "biomass", "kerosene"]);

export const CookingSchema = z
  .object({
    fuel: CookingFuelSchema.default("lpg"),
    hasExhaust: z.boolean().default(true),
  })
  .strict();

export const HeatingModeSchema = z.enum(["none", "electric", "gas", "coal-or-wood", "kerosene"]);

export const HeatingSchema = z
  .object({
    mode: HeatingModeSchema.default("none"),
  })
  .strict();

export const PurifierSpecSchema = z
  .object({
    cadrM3h: z.number().min(0).max(2000),
  })
  .strict();

export const HomeSchema = z
  .object({
    purifier: PurifierSpecSchema.optional(),
    bedroomAreaM2: z.number().min(1).max(200).default(15),
    ceilingM: z.number().min(1.5).max(6).default(3),
    windowsSealable: z.boolean().default(true),
  })
  .strict();

export const HabitsSchema = z
  .object({
    outdoorExercise: z.enum(["morning", "evening", "none"]).default("morning"),
    incenseOrCoils: z.boolean().default(true),
    indoorSmoking: z.boolean().default(false),
  })
  .strict();

export const HouseholdProfileSchema = z
  .object({
    presetName: z.string().optional(),
    members: MembersSchema.default({
      under5: 0,
      age6to17: 0,
      adults: 2,
      age65plus: 0,
      pregnant: false,
    }),
    sensitivities: SensitivitiesSchema.default({
      respiratory: false,
      heart: false,
    }),
    commute: CommuteSchema.default({
      mode: "two-wheeler",
      kmOneWay: 8,
      daysPerWeek: 5,
      canWfh: false,
    }),
    cooking: CookingSchema.default({
      fuel: "lpg",
      hasExhaust: true,
    }),
    heating: HeatingSchema.default({
      mode: "none",
    }),
    home: HomeSchema.default({
      bedroomAreaM2: 15,
      ceilingM: 3,
      windowsSealable: true,
    }),
    habits: HabitsSchema.default({
      outdoorExercise: "morning",
      incenseOrCoils: true,
      indoorSmoking: false,
    }),
  })
  .strict();

// --- Context & Plan Schemas ---

export const UserContextSchema = z
  .object({
    air: AirSnapshotSchema,
    profile: HouseholdProfileSchema,
    now: z.string().min(1),
    timezone: z.string().min(1),
  })
  .strict();

export const SafetyAlertSchema = z
  .object({
    id: z.string(),
    title: z.string(),
    message: z.string(),
    severity: z.enum(["critical", "warning"]),
    actionNeeded: z.string(),
    dismissible: z.boolean(),
  })
  .strict();

export const CleanestWindowSchema = z
  .object({
    start: z.string(),
    end: z.string(),
    durationMin: z.number().min(60),
    avgPm25: z.number().min(0),
    aqiCategory: z.string(),
    isClean: z.boolean(),
    recommendation: z.string(),
  })
  .strict();

export const ActionItemSchema = z
  .object({
    ruleId: z.string(),
    pillar: z.enum(["P1", "P2", "P3", "P4", "P5"]),
    title: z.string(),
    description: z.string(),
    triggers: z.array(z.string()),
    priority: z.enum(["critical", "high", "medium", "low"]),
    effort: z.enum(["low", "medium", "high"]),
    costBand: z.enum(["free", "low", "moderate", "investment"]),
    impactRef: z.string(),
    timing: z.string().optional(),
  })
  .strict();

export const ImpactSummarySchema = z
  .object({
    pm25ExposureReductionPct: z.number().min(0).max(100),
    avoidedCo2eKgPerWeek: z.number().min(0),
    avoidedNoxGramsPerWeek: z.number().min(0),
    avoidedPmGramsPerWeek: z.number().min(0),
    plainLanguageExplanation: z.string(),
    formulas: z.array(z.string()),
  })
  .strict();

export const PersonalRiskSchema = z
  .object({
    score: z.number().min(0).max(100),
    label: z.enum(["Low", "Moderate", "High", "Very High", "Severe"]),
    band: z.string(),
    triggers: z.array(z.string()),
  })
  .strict();

export const AssistantPlanSchema = z
  .object({
    risk: PersonalRiskSchema,
    alerts: z.array(SafetyAlertSchema),
    bestWindows: z.array(CleanestWindowSchema),
    routine: z.array(ActionItemSchema),
    indoorHacks: z.array(ActionItemSchema),
    alternatives: z.array(ActionItemSchema),
    impacts: ImpactSummarySchema,
    generatedAt: z.string(),
  })
  .strict();

// --- AI Narrative and Chat Schemas ---

export const AiCardSchema = z
  .object({
    ruleId: z.string(),
    headline: z.string(),
    explanation: z.string(),
  })
  .strict();

export const AiPlanNarrativeSchema = z
  .object({
    summary: z.string(),
    cards: z.array(AiCardSchema),
    encouragement: z.string(),
  })
  .strict();

export const PlanResponseSchema = z
  .object({
    plan: AssistantPlanSchema,
    narrative: AiPlanNarrativeSchema,
    aiUsed: z.boolean(),
    dataAttribution: z.string(),
  })
  .strict();

export const ChatTurnSchema = z
  .object({
    role: z.enum(["user", "assistant"]),
    content: z.string().max(1000),
  })
  .strict();

export const ChatRequestSchema = z
  .object({
    message: z.string().min(1).max(1000),
    history: z.array(ChatTurnSchema).max(8).default([]),
    context: UserContextSchema,
    language: z.enum(["en", "hi"]).default("en"),
  })
  .strict();
