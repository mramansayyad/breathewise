import { Router } from "express";
import { ChatRequestSchema } from "../../shared/schemas.js";
import { geminiService } from "../services/ai/gemini.js";
import { AppError } from "../lib/errors.js";

export const chatRouter = Router();

chatRouter.post("/", async (req, res, next) => {
  try {
    const parsed = ChatRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      throw AppError.badRequest("Invalid chat request payload.", parsed.error.format());
    }

    const { message, history, context, language } = parsed.data;

    // Set Server-Sent Events headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader(
      "Connection",
      req.headers.connection === "close" || process.env.NODE_ENV === "test" ? "close" : "keep-alive"
    );
    res.setHeader("X-Accel-Buffering", "no"); // Disable proxy buffering (Nginx / Cloud Run)

    // Flush headers if method exists
    if (typeof (res as unknown as { flushHeaders?: () => void }).flushHeaders === "function") {
      (res as unknown as { flushHeaders: () => void }).flushHeaders();
    }

    let isClientConnected = true;
    res.on("close", () => {
      if (!res.writableEnded) {
        isClientConnected = false;
      }
    });

    await geminiService.streamChat(message, history, context, language, (chunk: string) => {
      if (isClientConnected && !res.writableEnded) {
        res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
      }
    });

    if (!res.writableEnded) {
      res.write("data: [DONE]\n\n");
      res.end();
    }
  } catch (err) {
    next(err);
  }
});
