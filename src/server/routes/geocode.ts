import { Router } from "express";
import { z } from "zod";
import { geocodingService } from "../services/geo/index.js";
import { AppError } from "../lib/errors.js";

export const geocodeRouter = Router();

const GeocodeQuerySchema = z.object({
  q: z.string().min(2).max(100),
});

geocodeRouter.get("/", async (req, res, next) => {
  try {
    const parsed = GeocodeQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw AppError.badRequest("Query parameter 'q' must be between 2 and 100 characters.");
    }

    const results = await geocodingService.searchCities(parsed.data.q);
    res.status(200).json({
      data: results,
      attribution: "Geocoding provided by Open-Meteo Geocoding API",
    });
  } catch (err) {
    next(err);
  }
});
