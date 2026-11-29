import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import { I18nProvider, useI18n } from "./index.js";

function DummyConsumer(): React.JSX.Element {
  const { language, setLanguage, t } = useI18n();
  return (
    <div>
      <span data-testid="lang">{language}</span>
      <span data-testid="title">{t("app.title")}</span>
      <span data-testid="interp">{t("community.customNotice", { societyName: "Green Park RWA" })}</span>
      <span data-testid="missing">{t("non.existent.key")}</span>
      <button onClick={() => setLanguage("hi")}>Switch to Hindi</button>
      <button onClick={() => setLanguage("en")}>Switch to English</button>
    </div>
  );
}

describe("i18n Provider & useI18n Unit Tests", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.lang = "en";
  });

  it("throws error when useI18n is called outside I18nProvider", () => {
    // Suppress console.error in React during error boundary test
    const spy = vi.spyOn(console, "error").mockImplementation(() => {
      // Intentionally suppressed for test
    });
    expect(() => render(<DummyConsumer />)).toThrow(
      "useI18n must be used within an I18nProvider"
    );
    spy.mockRestore();
  });

  it("provides default English translations and updates language to Hindi", () => {
    render(
      <I18nProvider>
        <DummyConsumer />
      </I18nProvider>
    );

    expect(screen.getByTestId("lang").textContent).toBe("en");
    expect(screen.getByTestId("title").textContent).toBe("BreatheWise");

    fireEvent.click(screen.getByRole("button", { name: "Switch to Hindi" }));
    expect(screen.getByTestId("lang").textContent).toBe("hi");
    expect(localStorage.getItem("breathewise_language")).toBe("hi");
    expect(document.documentElement.lang).toBe("hi");

    fireEvent.click(screen.getByRole("button", { name: "Switch to English" }));
    expect(screen.getByTestId("lang").textContent).toBe("en");
    expect(localStorage.getItem("breathewise_language")).toBe("en");
  });

  it("interpolates replacement tokens in translation strings", () => {
    render(
      <I18nProvider>
        <DummyConsumer />
      </I18nProvider>
    );

    expect(screen.getByTestId("interp").textContent).toContain("Green Park RWA");
  });

  it("returns raw key path if translation key does not exist", () => {
    render(
      <I18nProvider>
        <DummyConsumer />
      </I18nProvider>
    );

    expect(screen.getByTestId("missing").textContent).toBe("non.existent.key");
  });

  it("initializes language from localStorage if valid", () => {
    localStorage.setItem("breathewise_language", "hi");
    render(
      <I18nProvider>
        <DummyConsumer />
      </I18nProvider>
    );

    expect(screen.getByTestId("lang").textContent).toBe("hi");
  });
});
