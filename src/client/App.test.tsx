import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { axe } from "vitest-axe";
import { I18nProvider } from "./i18n/index.js";
import { App } from "./App.js";

describe("App Shell Integration & Tab Navigation (axe)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    // Set an initial profile so onboarding doesn't pop up immediately
    localStorage.setItem(
      "breathewise_profile",
      JSON.stringify({
        members: { under5: 1, age6to17: 0, adults: 2, age65plus: 0, pregnant: false },
        sensitivities: { respiratory: false, heart: false },
        commute: { mode: "car", kmOneWay: 8, daysPerWeek: 5, canWfh: true },
        cooking: { fuel: "lpg", hasExhaust: true },
        heating: { mode: "none" },
        home: { bedroomAreaM2: 15, ceilingM: 3, windowsSealable: true },
        habits: { outdoorExercise: "none", incenseOrCoils: false, indoorSmoking: false },
      })
    );
  });

  it("renders header, nav tabs, switches views, and passes axe accessibility audit", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: {
          location: { lat: 28.61, lng: 77.23, name: "Delhi", timezone: "Asia/Kolkata" },
          current: {
            aqi: 382,
            category: "Severe",
            indexName: "India NAQI",
            dominantPollutant: "pm25",
            pollutants: { pm25: 282, pm10: 425 },
          },
          hourly: [{ time: "2026-11-29T12:00:00Z", pm25: 250, aqi: 350 }],
          source: "fixture",
          fetchedAt: "2026-11-29T08:00:00Z",
        },
      }),
    });
    vi.stubGlobal("fetch", mockFetch);

    const { container } = render(
      <I18nProvider>
        <App />
      </I18nProvider>
    );

    // Initial Dashboard view
    expect(screen.getByText("BreatheWise")).toBeDefined();
    expect(screen.getByRole("main")).toBeDefined();

    let results = await axe(container);
    expect(results).toHaveNoViolations();

    // Switch to Today's Plan
    const planTab = screen.getByRole("button", { name: /Today's Plan/i });
    fireEvent.click(planTab);
    expect(screen.getByText(/Today's Guidance Summary/i)).toBeDefined();

    results = await axe(container);
    expect(results).toHaveNoViolations();

    // Switch to Indoor Hacks
    const indoorTab = screen.getByRole("button", { name: /Indoor Hacks/i });
    fireEvent.click(indoorTab);
    expect(screen.getByText(/Bedroom Clean Room & Purifier Calculator/i)).toBeDefined();

    // Switch to Sustainable Swaps
    const altTab = screen.getByRole("button", { name: /Sustainable Swaps/i });
    fireEvent.click(altTab);
    expect(screen.getByText(/Clean Transit Swaps/i)).toBeDefined();

    // Switch to Impact Simulator
    const impactTab = screen.getByRole("button", { name: /Impact Simulator/i });
    fireEvent.click(impactTab);
    expect(screen.getByText(/Interactive What-If Impact Simulator/i)).toBeDefined();

    // Switch to Society Advisory
    const commTab = screen.getByRole("button", { name: /Society Advisory/i });
    fireEvent.click(commTab);
    expect(screen.getByText(/Housing Society & Neighborhood Smog Advisory/i)).toBeDefined();

    // Switch to Settings
    const settingsTab = screen.getByRole("button", { name: /Settings/i });
    fireEvent.click(settingsTab);
    expect(screen.getByText(/Accessibility & Preferences/i)).toBeDefined();

    // Open Chat Drawer
    const chatBtn = screen.getByRole("button", { name: /Open chat assistant/i });
    fireEvent.click(chatBtn);
    await waitFor(() => {
      expect(screen.getByRole("dialog", { name: "Ask BreatheWise chat" })).toBeDefined();
    });

    results = await axe(container);
    expect(results).toHaveNoViolations();
  }, 15000);
});
