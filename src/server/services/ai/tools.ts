import { z } from "zod";
import { Type } from "@google/genai";
import type { UserContext } from "../../../shared/types.js";
import { generateAssistantPlan } from "../../../shared/engine/index.js";
import { simulateImpactWhatIf } from "../../../shared/impact/emissions.js";

// Tool schemas for validation
export const GetBestWindowArgsSchema = z.object({
  durationMin: z.number().int().min(60).max(360).default(60),
});

export const EstimateImpactArgsSchema = z.object({
  metroDaysPerWeek: z.number().int().min(0).max(7).default(5),
  purifierHoursPerDay: z.number().int().min(0).max(24).default(12),
  heatingFuelSwap: z.boolean().default(false),
});

/**
 * Tool definitions exposed to Gemini Function Calling.
 */
export const GEMINI_TOOLS = [
  {
    functionDeclarations: [
      {
        name: "getCurrentAir",
        description: "Returns the current live air quality conditions, AQI, and pollutant levels.",
        parameters: {
          type: Type.OBJECT,
          properties: {},
        },
      },
      {
        name: "getBestWindow",
        description:
          "Finds the cleanest outdoor window in the next 24 hours between 06:00 and 21:00.",
        parameters: {
          type: Type.OBJECT,
          properties: {
            durationMin: {
              type: Type.INTEGER,
              description: "Desired window duration in minutes (minimum 60).",
            },
          },
        },
      },
      {
        name: "getPlan",
        description: "Generates the complete personalized decision plan for the household.",
        parameters: {
          type: Type.OBJECT,
          properties: {},
        },
      },
      {
        name: "estimateImpact",
        description:
          "Calculates the quantified PM2.5 exposure reduction and avoided CO2e emissions for choices.",
        parameters: {
          type: Type.OBJECT,
          properties: {
            metroDaysPerWeek: {
              type: Type.INTEGER,
              description: "Days per week shifted from private car/two-wheeler to metro.",
            },
            purifierHoursPerDay: {
              type: Type.INTEGER,
              description: "Hours per day air purifier is operated in bedroom.",
            },
            heatingFuelSwap: {
              type: Type.BOOLEAN,
              description: "Whether combustion heating is swapped for clean electric.",
            },
          },
        },
      },
    ],
  },
];

/**
 * Whitelisted tool executor.
 * Dispatches only known safe tools and validates parameters with Zod.
 */
export function executeToolCall(
  name: string,
  args: unknown,
  context: UserContext
): Record<string, unknown> {
  const plan = generateAssistantPlan(context);

  switch (name) {
    case "getCurrentAir":
      return {
        aqi: context.air.current.aqi,
        category: context.air.current.category,
        indexName: context.air.current.indexName,
        pollutants: context.air.current.pollutants,
        dominantPollutant: context.air.current.dominantPollutant,
        location: context.air.location.name,
      };

    case "getBestWindow": {
      const best = plan.bestWindows[0];
      if (!best) {
        return { message: "No suitable outdoor window found; stay indoors." };
      }
      return {
        start: best.start,
        end: best.end,
        avgPm25: best.avgPm25,
        category: best.aqiCategory,
        isClean: best.isClean,
        recommendation: best.recommendation,
      };
    }

    case "getPlan":
      return {
        riskScore: plan.risk.score,
        riskLabel: plan.risk.label,
        alerts: plan.alerts.map((a) => a.title),
        topRoutines: plan.routine.slice(0, 3).map((r) => r.title),
        indoorHacks: plan.indoorHacks.slice(0, 3).map((h) => h.title),
        alternatives: plan.alternatives.slice(0, 2).map((a) => a.title),
        exposureReduction: `${plan.impacts.pm25ExposureReductionPct}%`,
      };

    case "estimateImpact": {
      const parsed = EstimateImpactArgsSchema.safeParse(args || {});
      const controls = parsed.success
        ? parsed.data
        : { metroDaysPerWeek: 5, purifierHoursPerDay: 12, heatingFuelSwap: false };

      const result = simulateImpactWhatIf(context.profile, context.air, controls);
      return {
        pm25ExposureReductionPct: result.pm25ExposureReductionPct,
        avoidedCo2eKgPerWeek: result.avoidedCo2eKgPerWeek,
        avoidedNoxGramsPerWeek: result.avoidedNoxGramsPerWeek,
        plainExplanation: result.plainLanguageExplanation,
      };
    }

    default:
      return { error: `Unknown or unauthorized tool: ${name}` };
  }
}
