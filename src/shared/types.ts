import { z } from "zod";
import {
  LocationSchema,
  PollutantsSchema,
  HourlyPointSchema,
  AirSnapshotSchema,
  HouseholdProfileSchema,
  CommuteModeSchema,
  CookingFuelSchema,
  HeatingModeSchema,
  UserContextSchema,
  SafetyAlertSchema,
  CleanestWindowSchema,
  ActionItemSchema,
  ImpactSummarySchema,
  PersonalRiskSchema,
  AssistantPlanSchema,
  AiCardSchema,
  AiPlanNarrativeSchema,
  PlanResponseSchema,
  ChatTurnSchema,
  ChatRequestSchema,
} from "./schemas.js";

export type Location = z.infer<typeof LocationSchema>;
export type Pollutants = z.infer<typeof PollutantsSchema>;
export type HourlyPoint = z.infer<typeof HourlyPointSchema>;
export type AirSnapshot = z.infer<typeof AirSnapshotSchema>;
export type HouseholdProfile = z.infer<typeof HouseholdProfileSchema>;
export type CommuteMode = z.infer<typeof CommuteModeSchema>;
export type CookingFuel = z.infer<typeof CookingFuelSchema>;
export type HeatingMode = z.infer<typeof HeatingModeSchema>;
export type UserContext = z.infer<typeof UserContextSchema>;
export type SafetyAlert = z.infer<typeof SafetyAlertSchema>;
export type CleanestWindow = z.infer<typeof CleanestWindowSchema>;
export type ActionItem = z.infer<typeof ActionItemSchema>;
export type ImpactSummary = z.infer<typeof ImpactSummarySchema>;
export type PersonalRisk = z.infer<typeof PersonalRiskSchema>;
export type AssistantPlan = z.infer<typeof AssistantPlanSchema>;
export type AiCard = z.infer<typeof AiCardSchema>;
export type AiPlanNarrative = z.infer<typeof AiPlanNarrativeSchema>;
export type PlanResponse = z.infer<typeof PlanResponseSchema>;
export type ChatTurn = z.infer<typeof ChatTurnSchema>;
export type ChatRequest = z.infer<typeof ChatRequestSchema>;

export type PillarId = "P1" | "P2" | "P3" | "P4" | "P5";
export type PriorityLevel = "critical" | "high" | "medium" | "low";
export type EffortLevel = "low" | "medium" | "high";
export type CostBand = "free" | "low" | "moderate" | "investment";
