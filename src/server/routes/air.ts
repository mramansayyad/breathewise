import { Router } from "express";
import { z } from "zod";
import { airQualityService } from "../services/air/index.js";
import { AppError } from "../lib/errors.js";

export const airRouter = Router();

const AirQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

airRouter.get("/", async (req, res, next) => {
  try {
    const parsed = AirQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw AppError.badRequest(
        "Invalid latitude or longitude coordinates.",
        parsed.error.format()
      );
    }

    const { lat, lng } = parsed.data;
    const snapshot = await airQualityService.getAirSnapshot(lat, lng);
    const attribution = airQualityService.getProviderAttribution(snapshot.source);

    res.setHeader("X-Air-Source", snapshot.source);
    res.status(200).json({
      data: snapshot,
      attribution,
    });
  } catch (err) {
    next(err);
  }
});
