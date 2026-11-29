import { pino } from "pino";
import { config } from "../config.js";

export const logger = pino({
  level: config.LOG_LEVEL,
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers['x-api-key']",
      "req.body.profile.sensitivities",
      "*.GEMINI_API_KEY",
      "*.GOOGLE_MAPS_API_KEY",
      "key",
      "apiKey",
      "password",
    ],
    censor: "[REDACTED]",
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});
