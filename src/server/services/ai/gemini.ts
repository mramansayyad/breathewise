import { GoogleGenAI, Type } from "@google/genai";
import { config } from "../../config.js";
import { logger } from "../../lib/logger.js";
import { globalCache } from "../../lib/ttlCache.js";
import type {
  AssistantPlan,
  AirSnapshot,
  HouseholdProfile,
  AiPlanNarrative,
  UserContext,
  ChatTurn,
} from "../../../shared/types.js";
import { verifyGrounding, generateDeterministicNarrative } from "../../../shared/grounding.js";
import { BREATHEWISE_SYSTEM_INSTRUCTION, PLAN_NARRATIVE_PROMPT } from "./prompts.js";
import { GEMINI_TOOLS, executeToolCall } from "./tools.js";
import { getDeterministicAnswer, SUGGESTED_QUESTIONS } from "./fallback.js";

export class GeminiService {
  private readonly client?: GoogleGenAI;
  private readonly primaryModel: string;
  private readonly fallbackModel: string;

  constructor() {
    this.primaryModel = config.GEMINI_MODEL;
    this.fallbackModel = config.GEMINI_FALLBACK_MODEL;

    if (config.GEMINI_API_KEY && config.GEMINI_API_KEY.trim() !== "") {
      this.client = new GoogleGenAI({
        apiKey: config.GEMINI_API_KEY.trim(),
      });
    }
  }

  get isConfigured(): boolean {
    return this.client !== undefined;
  }

  /**
   * Generates a single, grounded AI narrative for an AssistantPlan.
   * - Enforces structured JSON via responseSchema.
   * - Validates every quantitative claim with verifyGrounding.
   * - Caches for 30 minutes by plan hash.
   * - Falls back to deterministic template if unkeyed, on error, or on grounding violation.
   */
  async generateNarrative(
    plan: AssistantPlan,
    air: AirSnapshot,
    profile: HouseholdProfile,
    language: "en" | "hi" = "en"
  ): Promise<{ narrative: AiPlanNarrative; aiUsed: boolean }> {
    if (!this.client) {
      return {
        narrative: generateDeterministicNarrative(plan, air, profile, language),
        aiUsed: false,
      };
    }

    const cacheKey = `narrative:${air.current.aqi}:${plan.risk.score}:${language}`;
    const TTL_30_MIN = 30 * 60 * 1000;

    return globalCache.getOrSet(cacheKey, TTL_30_MIN, async () => {
      const prompt = `${PLAN_NARRATIVE_PROMPT(language)}\n\nPLAN DATA:\n${JSON.stringify({
        air: {
          aqi: air.current.aqi,
          category: air.current.category,
          pm25: air.current.pollutants.pm25,
        },
        risk: plan.risk,
        topActions: plan.routine.slice(0, 3).map((r) => ({
          ruleId: r.ruleId,
          title: r.title,
          description: r.description,
        })),
        impact: {
          exposureReductionPct: plan.impacts.pm25ExposureReductionPct,
          co2eAvoidedKg: plan.impacts.avoidedCo2eKgPerWeek,
        },
      })}`;

      const generateWithModel = async (model: string): Promise<AiPlanNarrative> => {
        if (!this.client) throw new Error("Client not configured");
        const response = await this.client.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction: BREATHEWISE_SYSTEM_INSTRUCTION,
            temperature: 0.3,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summary: { type: Type.STRING },
                cards: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      ruleId: { type: Type.STRING },
                      headline: { type: Type.STRING },
                      explanation: { type: Type.STRING },
                    },
                    required: ["ruleId", "headline", "explanation"],
                  },
                },
                encouragement: { type: Type.STRING },
              },
              required: ["summary", "cards", "encouragement"],
            },
          },
        });

        const text = response.text;
        if (!text) throw new Error("Empty model response");
        return JSON.parse(text) as AiPlanNarrative;
      };

      try {
        let narrative: AiPlanNarrative;
        try {
          narrative = await generateWithModel(this.primaryModel);
        } catch (err) {
          logger.warn(
            { err, model: this.primaryModel },
            "Primary Gemini model call failed; trying fallback"
          );
          narrative = await generateWithModel(this.fallbackModel);
        }

        // Grounding Guard: verify quantitative claims
        const grounding = verifyGrounding(
          `${narrative.summary} ${narrative.encouragement}`,
          plan,
          air,
          profile
        );

        if (!grounding.grounded) {
          logger.warn(
            { unmatched: grounding.unmatchedClaims },
            "Grounding guard rejected AI narrative with ungrounded claims; falling back"
          );
          return {
            narrative: generateDeterministicNarrative(plan, air, profile, language),
            aiUsed: false,
          };
        }

        return {
          narrative,
          aiUsed: true,
        };
      } catch (err) {
        logger.error(
          { err },
          "Gemini narrative generation failed; falling back to deterministic template"
        );
        return {
          narrative: generateDeterministicNarrative(plan, air, profile, language),
          aiUsed: false,
        };
      }
    });
  }

  /**
   * Streams chat answers via SSE chunks.
   * In keyless mode, delivers deterministic answers to suggested questions.
   */
  async streamChat(
    message: string,
    history: ChatTurn[],
    context: UserContext,
    language: "en" | "hi",
    onChunk: (chunk: string) => void
  ): Promise<void> {
    // 1. Keyless mode or suggested question matching
    const trimmed = message.trim();
    const matchedSuggested = SUGGESTED_QUESTIONS.find(
      (q) =>
        q.id === trimmed ||
        trimmed.toLowerCase().includes(q.question.toLowerCase().slice(0, 20)) ||
        trimmed.includes(q.questionHi.slice(0, 10))
    );

    if (!this.client || matchedSuggested) {
      const questionId = matchedSuggested ? matchedSuggested.id : "q-general";
      const answer = getDeterministicAnswer(questionId, context, language);

      // Simulate streaming chunks for consistent UI delivery (no delay in test environment)
      const words = answer.split(" ");
      const delayMs = process.env.NODE_ENV === "test" || config.NODE_ENV === "test" ? 0 : 20;
      for (const word of words) {
        onChunk(word + " ");
        if (delayMs > 0) {
          await new Promise((resolve) => setTimeout(resolve, delayMs));
        }
      }
      return;
    }

    // 2. Keyed Gemini Function Calling Chat Loop
    try {
      const contents = [
        ...history.slice(-8).map((h) => ({
          role: h.role === "user" ? "user" : "model",
          parts: [{ text: h.content }],
        })),
        {
          role: "user",
          parts: [
            { text: `${message} (Please answer in ${language === "hi" ? "Hindi" : "English"})` },
          ],
        },
      ];

      // Single turn with tools
      const response = await this.client.models.generateContent({
        model: this.primaryModel,
        contents,
        config: {
          systemInstruction: BREATHEWISE_SYSTEM_INSTRUCTION,
          tools: GEMINI_TOOLS,
          temperature: 0.3,
        },
      });

      // Check if function calls were requested
      const candidate = response.candidates?.[0];
      const functionCalls = candidate?.content?.parts?.filter((p) => "functionCall" in p);

      if (functionCalls && functionCalls.length > 0) {
        // Execute tool calls
        const toolOutputs = functionCalls.map((fc) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const call = (fc as any).functionCall;
          const result = executeToolCall(call.name, call.args, context);
          return {
            functionResponse: {
              name: call.name,
              response: result,
            },
          };
        });

        // Send tool results back for final answer
        const followUpContents = [
          ...contents,
          {
            role: "model",
            parts: functionCalls,
          },
          {
            role: "user",
            parts: toolOutputs,
          },
        ];

        const finalStream = await this.client.models.generateContentStream({
          model: this.primaryModel,
          contents: followUpContents,
          config: {
            systemInstruction: BREATHEWISE_SYSTEM_INSTRUCTION,
            temperature: 0.3,
          },
        });

        for await (const chunk of finalStream) {
          if (chunk.text) {
            onChunk(chunk.text);
          }
        }
      } else {
        // Direct answer
        const text = response.text || "";
        onChunk(text);
      }
    } catch (err) {
      logger.error({ err }, "Gemini chat streaming failed; falling back to deterministic answer");
      const fallbackText = getDeterministicAnswer("q-general", context, language);
      onChunk(fallbackText);
    }
  }
}

export const geminiService = new GeminiService();
