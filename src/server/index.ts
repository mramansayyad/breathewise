import { createApp } from "./app.js";
import { config } from "./config.js";
import { logger } from "./lib/logger.js";

const app = createApp();

const server = app.listen(config.PORT, () => {
  logger.info(
    {
      port: config.PORT,
      env: config.NODE_ENV,
      version: "1.0.0",
      geminiConfigured: config.GEMINI_API_KEY !== undefined && config.GEMINI_API_KEY.trim() !== "",
      googleMapsConfigured:
        config.GOOGLE_MAPS_API_KEY !== undefined && config.GOOGLE_MAPS_API_KEY.trim() !== "",
    },
    "BreatheWise Urban Air Quality Assistant server running"
  );
});

// Graceful shutdown handler for Google Cloud Run container restarts
function shutdown(signal: string): void {
  logger.info({ signal }, "Received termination signal; starting graceful shutdown");
  server.close((err) => {
    if (err) {
      logger.error({ err }, "Error during HTTP server close");
      process.exit(1);
    }
    logger.info("HTTP server closed cleanly. Exiting process.");
    process.exit(0);
  });

  // Force exit after 10s timeout
  setTimeout(() => {
    logger.error("Shutdown timed out; forcing process termination");
    process.exit(1);
  }, 10000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
