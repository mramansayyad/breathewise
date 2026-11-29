export interface AqiBandConfig {
  category: string;
  minAqi: number;
  maxAqi: number;
  color: string;
  textColor: string;
  icon: string;
  severityLevel: "good" | "moderate" | "poor" | "very_poor" | "severe";
  description: string;
}

export const AQI_BANDS: Record<string, AqiBandConfig> = {
  Good: {
    category: "Good",
    minAqi: 0,
    maxAqi: 50,
    color: "#2e7d32", // Forest green
    textColor: "#ffffff",
    icon: "🌱",
    severityLevel: "good",
    description: "Air quality is satisfactory and poses little or no risk.",
  },
  Satisfactory: {
    category: "Satisfactory",
    minAqi: 51,
    maxAqi: 100,
    color: "#43a047", // Light green
    textColor: "#ffffff",
    icon: "🍃",
    severityLevel: "good",
    description: "Acceptable air quality; minor breathing discomfort to sensitive people.",
  },
  Moderate: {
    category: "Moderate",
    minAqi: 101,
    maxAqi: 200,
    color: "#fbc02d", // Amber / warm yellow
    textColor: "#1a1a1a", // High-contrast dark text (passes >=4.5:1 on yellow)
    icon: "⛅",
    severityLevel: "moderate",
    description: "Breathing discomfort to sensitive groups with lung or heart issues.",
  },
  "Unhealthy for Sensitive Groups": {
    category: "Unhealthy for Sensitive Groups",
    minAqi: 101,
    maxAqi: 150,
    color: "#fb8c00", // Orange
    textColor: "#1a1a1a", // High contrast dark text on orange (>=4.5:1)
    icon: "⚠️",
    severityLevel: "moderate",
    description: "Members of sensitive groups may experience health effects.",
  },
  Poor: {
    category: "Poor",
    minAqi: 201,
    maxAqi: 300,
    color: "#e65100", // Deep amber/orange
    textColor: "#ffffff", // Passes >=4.5:1 on deep amber
    icon: "😷",
    severityLevel: "poor",
    description: "Breathing discomfort to most people on prolonged exposure.",
  },
  Unhealthy: {
    category: "Unhealthy",
    minAqi: 151,
    maxAqi: 200,
    color: "#e53935", // Red
    textColor: "#ffffff",
    icon: "😷",
    severityLevel: "poor",
    description: "Everyone may begin to experience health effects.",
  },
  "Very Poor": {
    category: "Very Poor",
    minAqi: 301,
    maxAqi: 400,
    color: "#b71c1c", // Dark red
    textColor: "#ffffff",
    icon: "🛑",
    severityLevel: "very_poor",
    description: "Respiratory illness on prolonged exposure; significant health hazard.",
  },
  "Very Unhealthy": {
    category: "Very Unhealthy",
    minAqi: 201,
    maxAqi: 300,
    color: "#8e24aa", // Deep purple
    textColor: "#ffffff",
    icon: "🛑",
    severityLevel: "very_poor",
    description: "Health alert: The risk of health effects is increased for everyone.",
  },
  Severe: {
    category: "Severe",
    minAqi: 401,
    maxAqi: 999,
    color: "#4a148c", // Deep purple/maroon
    textColor: "#ffffff",
    icon: "☠️",
    severityLevel: "severe",
    description: "Emergency conditions; severe respiratory impacts on healthy people.",
  },
  Hazardous: {
    category: "Hazardous",
    minAqi: 301,
    maxAqi: 999,
    color: "#3e124c", // Ultra dark violet
    textColor: "#ffffff",
    icon: "☠️",
    severityLevel: "severe",
    description: "Health warning of emergency conditions. Entire population affected.",
  },
};

export function getAqiBandConfig(category: string): AqiBandConfig {
  return (
    AQI_BANDS[category] ?? {
      category,
      minAqi: 0,
      maxAqi: 500,
      color: "#616161",
      textColor: "#ffffff",
      icon: "🌫️",
      severityLevel: "moderate",
      description: "Air quality status",
    }
  );
}
