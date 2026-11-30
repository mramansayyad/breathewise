import type { AirSnapshot } from "../../../shared/types.js";

export interface AirQualityProvider {
  readonly name: string;
  getAirQuality(lat: number, lng: number): Promise<AirSnapshot>;
}
