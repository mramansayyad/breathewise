import { Router } from "express";
import { z } from "zod";
import { UserContextSchema } from "../../shared/schemas.js";
import { generateAssistantPlan } from "../../shared/engine/index.js";
import { geminiService } from "../services/ai/gemini.js";
import { airQualityService } from "../services/air/index.js";
import { AppError } from "../lib/errors.js";

export const planRouter = Router();

const PlanRequestBodySchema = z
  .object({
    context: UserContextSchema,
    language: z.enum(["en", "hi"]).default("en"),
  })
  .strict();

planRouter.post("/", async (req, res, next) => {
  try {
    const parsed = PlanRequestBodySchema.safeParse(req.body);
    if (!parsed.success) {
      throw AppError.badRequest("Invalid plan generation request payload.", parsed.error.format());
    }

    const { context, language } = parsed.data;

    // 1. Deterministic pure decision engine execution
    const plan = generateAssistantPlan(context);

    // 2. Single call to GenAI Layer for narrative explanation (with fallback)
    const { narrative, aiUsed } = await geminiService.generateNarrative(
      plan,
      context.air,
      context.profile,
      language
    );

    const dataAttribution = airQualityService.getProviderAttribution(context.air.source);

    res.status(200).json({
      plan,
      narrative,
      aiUsed,
      dataAttribution,
    });
  } catch (err) {
    next(err);
  }
});
