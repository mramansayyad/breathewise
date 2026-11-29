import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { axe } from "vitest-axe";
import { I18nProvider } from "../i18n/index.js";
import { OnboardingModal } from "./onboarding/OnboardingModal.js";
import { DashboardView } from "./dashboard/DashboardView.js";
import { PlanView } from "./plan/PlanView.js";
import { IndoorView } from "./indoor/IndoorView.js";
import { AlternativesView } from "./alternatives/AlternativesView.js";
import { ImpactView } from "./impact/ImpactView.js";
import { CommunityView } from "./community/CommunityView.js";
import { SettingsView } from "./settings/SettingsView.js";
import { ChatDrawer } from "./chat/ChatDrawer.js";
import type { AirSnapshot, HouseholdProfile, AssistantPlan, UserContext } from "@shared/types.js";

const mockAir: AirSnapshot = {
  location: { lat: 28.61, lng: 77.23, name: "Delhi", timezone: "Asia/Kolkata" },
  current: {
    aqi: 382,
    category: "Severe",
    indexName: "India NAQI",
    dominantPollutant: "pm25",
    pollutants: { pm25: 282, pm10: 425, no2: 88, o3: 45, co: 1950, so2: 24 },
  },
  hourly: [
    { time: "2026-11-29T12:00:00+05:30", pm25: 180, aqi: 270 },
    { time: "2026-11-29T13:00:00+05:30", pm25: 175, aqi: 265 },
  ],
  source: "fixture",
  fetchedAt: "2026-11-29T08:00:00.000Z",
};

const mockProfile: HouseholdProfile = {
  members: { under5: 1, age6to17: 0, adults: 2, age65plus: 0, pregnant: false },
  sensitivities: { respiratory: false, heart: false },
  commute: { mode: "car", kmOneWay: 8, daysPerWeek: 5, canWfh: true },
  cooking: { fuel: "lpg", hasExhaust: true },
  heating: { mode: "electric" },
  home: { purifier: { cadrM3h: 250 }, bedroomAreaM2: 15, ceilingM: 3, windowsSealable: true },
  habits: { outdoorExercise: "none", incenseOrCoils: false, indoorSmoking: false },
};

const mockPlan: AssistantPlan = {
  risk: {
    score: 95,
    label: "Severe",
    band: "Severe",
    triggers: ["PM2.5 > 250", "Toddler at home"],
  },
  alerts: [
    {
      id: "ALERT-CO",
      title: "Carbon Monoxide Risk",
      message: "Do not burn coal or wood indoors.",
      severity: "critical",
      actionNeeded: "Extinguish coal heaters and use electric alternatives.",
      dismissible: false,
    },
  ],
  bestWindows: [
    {
      start: "12:00",
      end: "14:00",
      durationMin: 120,
      avgPm25: 175,
      aqiCategory: "Very Poor",
      isClean: false,
      recommendation: "Midday is cleanest, but still Very Poor. Keep exposure brief.",
    },
  ],
  routine: [
    {
      ruleId: "ROUTINE-MASK",
      pillar: "P1",
      title: "Wear N95 Outdoors",
      description: "Wear well-fitted N95 for necessary outdoor trips.",
      timing: "all-day",
      priority: "high",
      effort: "low",
      costBand: "low",
      impactRef: "pm25_mask_n95_reduction",
      triggers: ["Severe AQI"],
    },
  ],
  indoorHacks: [
    {
      ruleId: "INDOOR-PURIFIER",
      pillar: "P2",
      title: "Run Purifier Overnight",
      description: "Maintain clean room in bedroom.",
      timing: "evening",
      priority: "high",
      effort: "low",
      costBand: "free",
      impactRef: "cadr_bedroom_purifier_reduction",
      triggers: ["Purifier present"],
    },
  ],
  alternatives: [
    {
      ruleId: "ALT-METRO",
      pillar: "P3",
      title: "Shift Commute to Metro",
      description: "Avoid in-traffic two-wheeler pollution.",
      timing: "all-day",
      priority: "medium",
      effort: "medium",
      costBand: "low",
      impactRef: "emission_factor_two_wheeler_g_km",
      triggers: ["Car commuter"],
    },
  ],
  impacts: {
    pm25ExposureReductionPct: 65,
    avoidedCo2eKgPerWeek: 15.4,
    avoidedNoxGramsPerWeek: 45.0,
    avoidedPmGramsPerWeek: 2.1,
    plainLanguageExplanation: "Significant exposure reduction.",
    formulas: [],
  },
  generatedAt: new Date().toISOString(),
};

const mockContext: UserContext = {
  air: mockAir,
  profile: mockProfile,
  now: "2026-11-29T10:00:00Z",
  timezone: "Asia/Kolkata",
};

const renderWithI18n = (ui: React.ReactElement) => {
  return render(<I18nProvider>{ui}</I18nProvider>);
};

describe("Client Feature Views & Accessibility (axe)", () => {
  describe("OnboardingModal", () => {
    it("renders presets, selects preset, and verifies zero axe violations", async () => {
      const handleSelect = vi.fn();
      const handleClose = vi.fn();

      const { container } = renderWithI18n(
        <OnboardingModal isOpen onSelectProfile={handleSelect} onClose={handleClose} />
      );

      expect(screen.getByText(/Family with Toddler/i)).toBeDefined();
      expect(screen.getByText(/Elderly Parents at Home/i)).toBeDefined();

      const elderlyCard = screen.getByText(/Elderly Parents at Home/i);
      fireEvent.click(elderlyCard);

      const confirmBtn = screen.getByRole("button", {
        name: /Generate Today's Smog Defense Plan/i,
      });
      fireEvent.click(confirmBtn);

      expect(handleSelect).toHaveBeenCalled();
      expect(handleClose).toHaveBeenCalled();

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it("supports keyboard and click selection across all presets and handles dialog close", () => {
      const handleSelect = vi.fn();
      const handleClose = vi.fn();

      renderWithI18n(
        <OnboardingModal isOpen onSelectProfile={handleSelect} onClose={handleClose} />
      );

      const toddlerCard = screen.getByText(/Family with Toddler/i);
      fireEvent.click(toddlerCard);
      fireEvent.keyDown(toddlerCard, { key: "Enter" });

      const elderlyCard = screen.getByText(/Elderly Parents at Home/i);
      fireEvent.keyDown(elderlyCard, { key: " " });

      const commuterCard = screen.getByText(/Daily Two-Wheeler Commuter/i);
      fireEvent.click(commuterCard);
      fireEvent.keyDown(commuterCard, { key: "Enter" });

      const outdoorCard = screen.getByText(/Outdoor Worker/i);
      fireEvent.click(outdoorCard);
      fireEvent.keyDown(outdoorCard, { key: " " });

      const closeBtn = screen.getByRole("button", { name: /Close dialog/i });
      fireEvent.click(closeBtn);
      expect(handleClose).toHaveBeenCalled();

      const confirmBtn = screen.getByRole("button", {
        name: /Generate Today's Smog Defense Plan/i,
      });
      fireEvent.click(confirmBtn);
      expect(handleSelect).toHaveBeenCalled();
    });
  });

  describe("DashboardView", () => {
    it("displays live AQI, dominant pollutant, pollutant grid, and passes axe check", async () => {
      const { container } = renderWithI18n(
        <DashboardView air={mockAir} bestWindow={mockPlan.bestWindows[0]} />
      );

      expect(screen.getByText("382")).toBeDefined();
      expect(screen.getAllByText(/Severe/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/PM2.5/i).length).toBeGreaterThan(0);
      expect(screen.getByText("282")).toBeDefined();
      expect(screen.getAllByText("µg/m³").length).toBeGreaterThan(0);

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("PlanView", () => {
    it("displays narrative summary, alerts, and routines with disclosures", async () => {
      const narrative = {
        summary: "Severe winter smog demands staying indoors.",
        cards: [
          {
            ruleId: "ROUTINE-MASK",
            headline: "Wear an N95",
            explanation: "Filters 95% of fine particulates.",
          },
        ],
        encouragement: "Stay safe and keep purifiers running.",
      };

      const { container } = renderWithI18n(
        <PlanView plan={mockPlan} narrative={narrative} />
      );

      expect(screen.getByText(/Today's Guidance Summary/i)).toBeDefined();
      expect(screen.getByText(/Severe winter smog demands staying indoors\./i)).toBeDefined();
      expect(screen.getByText(/Carbon Monoxide Risk/i)).toBeDefined();
      expect(screen.getByText(/Wear N95 Outdoors/i)).toBeDefined();

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("IndoorView", () => {
    it("dynamically calculates ACH, responds to input adjustments, and renders DIY instructions", async () => {
      const { container } = renderWithI18n(<IndoorView />);

      expect(screen.getByText(/Bedroom Clean Room & Purifier Calculator/i)).toBeDefined();
      expect(screen.getAllByText(/Air Changes per Hour \(ACH\)/i).length).toBeGreaterThan(0);
      expect(screen.getByText(/Corsi-Rosenthal Box Fan DIY Hack/i)).toBeDefined();

      // Change inputs to test calculation
      const areaInput = screen.getByLabelText(/Bedroom Floor Area/i);
      fireEvent.change(areaInput, { target: { value: "50" } });
      expect((areaInput as HTMLInputElement).value).toBe("50");

      const heightInput = screen.getByLabelText(/Ceiling Height/i);
      fireEvent.change(heightInput, { target: { value: "3.5" } });
      expect((heightInput as HTMLInputElement).value).toBe("3.5");

      const cadrInput = screen.getByLabelText(/Purifier CADR/i);
      fireEvent.change(cadrInput, { target: { value: "100" } });
      expect((cadrInput as HTMLInputElement).value).toBe("100");

      // Verify insufficient ACH warning badge
      expect(screen.getByText(/Insufficient air changes/i)).toBeDefined();

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("AlternativesView", () => {
    it("renders clean transit, heating, and mosquito coil swap cards", async () => {
      const { container } = renderWithI18n(<AlternativesView />);

      expect(screen.getByText(/Clean Transit Swaps/i)).toBeDefined();
      expect(screen.getByText(/Clean Cooking & Heating/i)).toBeDefined();
      expect(screen.getByText(/Incense & Mosquito Coil Swaps/i)).toBeDefined();

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("ImpactView", () => {
    it("updates what-if simulation across sliders and fuel checkbox, passing axe audit", async () => {
      const { container } = renderWithI18n(
        <ImpactView air={mockAir} profile={mockProfile} />
      );

      expect(screen.getByText(/Interactive What-If Impact Simulator/i)).toBeDefined();
      expect(screen.getByText(/Inhaled PM2\.5 Dose Reduction/i)).toBeDefined();

      // Adjust metro days slider
      const metroSlider = screen.getByLabelText(/Metro Commute Days per Week/i);
      fireEvent.change(metroSlider, { target: { value: "4" } });
      expect((metroSlider as HTMLInputElement).value).toBe("4");

      // Adjust purifier hours slider
      const purifierSlider = screen.getByLabelText(/Bedroom Purifier Run Hours/i);
      fireEvent.change(purifierSlider, { target: { value: "18" } });
      expect((purifierSlider as HTMLInputElement).value).toBe("18");

      // Toggle combustion heating checkbox
      const fuelCheckbox = screen.getByLabelText(/Swap Combustion Heating for Clean Electric/i);
      fireEvent.click(fuelCheckbox);
      expect((fuelCheckbox as HTMLInputElement).checked).toBe(true);
      fireEvent.click(fuelCheckbox);
      expect((fuelCheckbox as HTMLInputElement).checked).toBe(false);

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("CommunityView", () => {
    it("generates RWA notice and copies to clipboard", async () => {
      const writeTextMock = vi.fn().mockResolvedValue(undefined);
      Object.assign(navigator, {
        clipboard: {
          writeText: writeTextMock,
        },
      });

      const { container } = renderWithI18n(<CommunityView air={mockAir} />);

      expect(screen.getByText(/Housing Society & Neighborhood Smog Advisory/i)).toBeDefined();
      const copyBtn = screen.getByRole("button", { name: /Copy Advisory to Clipboard/i });
      fireEvent.click(copyBtn);

      expect(writeTextMock).toHaveBeenCalled();

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("SettingsView", () => {
    it("switches language, toggles high contrast, scales font size, and resets data", async () => {
      const handleReset = vi.fn();

      const { container } = renderWithI18n(<SettingsView onResetData={handleReset} />);

      expect(screen.getByText(/Accessibility & Preferences/i)).toBeDefined();

      // Switch language to Hindi and then back to English
      const hindiBtn = screen.getByRole("button", { name: "हिन्दी" });
      fireEvent.click(hindiBtn);
      expect(localStorage.getItem("breathewise_language")).toBe("hi");

      const englishBtn = screen.getByRole("button", { name: "English" });
      fireEvent.click(englishBtn);
      expect(localStorage.getItem("breathewise_language")).toBe("en");

      // Toggle high contrast on and off
      const contrastBtn = screen.getByRole("button", { name: /Disabled/i });
      fireEvent.click(contrastBtn);
      expect(document.documentElement.getAttribute("data-high-contrast")).toBe("true");

      const contrastEnabledBtn = screen.getByRole("button", { name: /Enabled/i });
      fireEvent.click(contrastEnabledBtn);
      expect(document.documentElement.getAttribute("data-high-contrast")).toBe("false");

      // Font size slider
      const fontSlider = screen.getByLabelText(/Font scale factor/i);
      fireEvent.change(fontSlider, { target: { value: "1.25" } });
      expect(document.documentElement.style.getPropertyValue("--font-scale")).toBe("1.25");

      // Reset profile
      const resetBtn = screen.getByRole("button", { name: /Reset Profile & Clear Data/i });
      fireEvent.click(resetBtn);
      expect(handleReset).toHaveBeenCalled();

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("ChatDrawer", () => {
    it("renders suggested questions and handles message sending", async () => {
      const handleClose = vi.fn();
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        body: {
          getReader: () => {
            let done = false;
            return {
              read: () => {
                if (!done) {
                  done = true;
                  return Promise.resolve({
                    value: new TextEncoder().encode(
                      'data: {"chunk": "Run purifier on high."}\n\ndata: [DONE]\n\n'
                    ),
                    done: false,
                  });
                }
                return Promise.resolve({ value: undefined, done: true });
              },
            };
          },
        },
      });
      vi.stubGlobal("fetch", mockFetch);

      const { container } = renderWithI18n(
        <ChatDrawer isOpen onClose={handleClose} context={mockContext} />
      );

      expect(
        screen.getByText(/When is the safest time for outdoor errands today\?/i)
      ).toBeDefined();

      const chip = screen.getByText(/When is the safest time for outdoor errands today\?/i);
      fireEvent.click(chip);

      await waitFor(() => {
        expect(screen.getByText(/Run purifier on high\./i)).toBeDefined();
      });

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });
});
