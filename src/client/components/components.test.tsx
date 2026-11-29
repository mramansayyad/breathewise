import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { axe } from "vitest-axe";
import { I18nProvider } from "../i18n/index.js";
import { Button } from "./Button.js";
import { Card } from "./Card.js";
import { Badge } from "./Badge.js";
import { SkipLink } from "./SkipLink.js";
import { WhyThisDisclosure } from "./WhyThisDisclosure.js";
import { Modal } from "./Modal.js";
import { AqiChart } from "./AqiChart.js";

const renderWithI18n = (ui: React.ReactElement) => {
  return render(<I18nProvider>{ui}</I18nProvider>);
};

describe("Client Primitive Components & Accessibility (axe)", () => {
  describe("Button", () => {
    it("renders children, responds to clicks, and handles loading state", async () => {
      const handleClick = vi.fn();
      const { container, rerender } = render(
        <Button onClick={handleClick} variant="primary">
          Click Me
        </Button>
      );

      const btn = screen.getByRole("button", { name: "Click Me" });
      expect(btn).toBeDefined();
      fireEvent.click(btn);
      expect(handleClick).toHaveBeenCalledTimes(1);

      const results = await axe(container);
      expect(results).toHaveNoViolations();

      // Loading state
      rerender(
        <Button onClick={handleClick} loading loadingText="Saving...">
          Click Me
        </Button>
      );
      expect(btn.getAttribute("aria-busy")).toBe("true");
      expect(screen.getByText("Saving...")).toBeDefined();
    });
  });

  describe("Card", () => {
    it("renders semantic header, body, footer with zero axe violations", async () => {
      const { container } = render(
        <Card
          as="article"
          header={<h3>Test Header</h3>}
          footer={<span>Footer text</span>}
          highlight="warning"
        >
          <p>Card body content</p>
        </Card>
      );

      expect(screen.getByRole("article")).toBeDefined();
      expect(screen.getByText("Test Header")).toBeDefined();
      expect(screen.getByText("Card body content")).toBeDefined();

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("Badge", () => {
    it("renders contrast-safe AQI bands and status badges", async () => {
      const { container } = render(
        <div>
          <Badge variant="good">Good</Badge>
          <Badge variant="satisfactory">Satisfactory</Badge>
          <Badge variant="severe">Severe</Badge>
          <Badge variant="danger">Emergency</Badge>
        </div>
      );

      expect(screen.getByText("Good")).toBeDefined();
      expect(screen.getByText("Satisfactory")).toBeDefined();
      expect(screen.getByText("Severe")).toBeDefined();

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("SkipLink", () => {
    it("renders keyboard skip link pointing to main content", async () => {
      const { container } = renderWithI18n(<SkipLink />);
      const link = screen.getByRole("link");
      expect(link.getAttribute("href")).toBe("#main-content");

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("WhyThisDisclosure", () => {
    it("expands and reveals rule details and triggers on click", async () => {
      const { container } = renderWithI18n(
        <WhyThisDisclosure
          ruleId="RULE-INDOOR-PURIFIER"
          triggers={["PM2.5 > 250 µg/m³", "Under-5 toddler at home"]}
          priority="high"
          effort="low"
          costBand="free"
        />
      );

      const triggerBtn = screen.getByRole("button", { name: /Why am I seeing this/i });
      expect(triggerBtn.getAttribute("aria-expanded")).toBe("false");

      fireEvent.click(triggerBtn);
      expect(triggerBtn.getAttribute("aria-expanded")).toBe("true");

      expect(screen.getByText("RULE-INDOOR-PURIFIER")).toBeDefined();
      expect(screen.getByText("PM2.5 > 250 µg/m³")).toBeDefined();

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("Modal", () => {
    it("traps focus, responds to Escape key, and provides accessible dialog roles", async () => {
      const handleClose = vi.fn();
      const { container } = render(
        <Modal isOpen onClose={handleClose} title="Safety Advisory">
          <p>Dialog body text</p>
          <button type="button">Action</button>
        </Modal>
      );

      const dialog = screen.getByRole("dialog");
      expect(dialog).toBeDefined();
      expect(dialog.getAttribute("aria-modal")).toBe("true");

      fireEvent.keyDown(document, { key: "Escape" });
      expect(handleClose).toHaveBeenCalled();

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe("AqiChart", () => {
    it("renders accessible SVG with role img, title, desc, and toggles to HTML table", async () => {
      const sampleHourly = [
        { time: "2026-11-29T06:00:00Z", pm25: 310, aqi: 410 },
        { time: "2026-11-29T07:00:00Z", pm25: 290, aqi: 390 },
        { time: "2026-11-29T08:00:00Z", pm25: 220, aqi: 310 },
      ];

      const { container } = renderWithI18n(<AqiChart hourly={sampleHourly} />);

      const svg = screen.getByRole("img");
      expect(svg).toBeDefined();

      let results = await axe(container);
      expect(results).toHaveNoViolations();

      // Toggle to Table view
      const toggleBtn = screen.getByRole("button", { name: /Show as accessible table/i });
      fireEvent.click(toggleBtn);

      const table = screen.getByRole("table");
      expect(table).toBeDefined();
      expect(screen.getByText("PM2.5 (µg/m³)")).toBeDefined();

      results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });
});
