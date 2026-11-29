import React, { useState, useEffect } from "react";
import { Card } from "../../components/Card.js";
import { Button } from "../../components/Button.js";
import { useI18n, type Language } from "../../i18n/index.js";
import styles from "./SettingsView.module.css";

export interface SettingsViewProps {
  onResetData: () => void;
}

export function SettingsView({ onResetData }: SettingsViewProps): React.JSX.Element {
  const { language, setLanguage, t } = useI18n();
  const [highContrast, setHighContrast] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return document.documentElement.getAttribute("data-high-contrast") === "true";
    }
    return false;
  });

  const [fontScale, setFontScale] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("breathewise_font_scale");
      return stored ? parseFloat(stored) : 1;
    }
    return 1;
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleToggleContrast = (): void => {
    const nextVal = !highContrast;
    setHighContrast(nextVal);
    if (typeof window !== "undefined") {
      document.documentElement.setAttribute("data-high-contrast", nextVal ? "true" : "false");
      localStorage.setItem("breathewise_high_contrast", nextVal ? "true" : "false");
    }
  };

  const handleFontScaleChange = (val: number): void => {
    setFontScale(val);
    if (typeof window !== "undefined") {
      document.documentElement.style.setProperty("--font-scale", val.toString());
      localStorage.setItem("breathewise_font_scale", val.toString());
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      document.documentElement.style.setProperty("--font-scale", fontScale.toString());
    }
  }, [fontScale]);

  const handleClearAll = (): void => {
    if (typeof window !== "undefined") {
      localStorage.clear();
      document.documentElement.removeAttribute("data-high-contrast");
      document.documentElement.style.removeProperty("--font-scale");
      setHighContrast(false);
      setFontScale(1);
    }
    onResetData();
    setToastMessage(t("settings.dataCleared"));
    setTimeout(() => setToastMessage(null), 3000);
  };

  return (
    <div className={styles.container}>
      <Card header={<h2>⚙️ {t("settings.title")}</h2>}>
        {/* Language Selection */}
        <div className={styles.settingItem}>
          <div className={styles.settingHeader}>
            <div>
              <span className={styles.settingTitle}>{t("settings.language")}</span>
              <p className={styles.settingDesc}>Choose your preferred interface language</p>
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <Button
                variant={language === "en" ? "primary" : "secondary"}
                onClick={() => setLanguage("en" as Language)}
              >
                English
              </Button>
              <Button
                variant={language === "hi" ? "primary" : "secondary"}
                onClick={() => setLanguage("hi" as Language)}
              >
                हिन्दी
              </Button>
            </div>
          </div>
        </div>

        {/* High Contrast Mode */}
        <div className={styles.settingItem}>
          <div className={styles.settingHeader}>
            <div>
              <span className={styles.settingTitle}>{t("settings.highContrast")}</span>
              <p className={styles.settingDesc}>{t("settings.highContrastDesc")}</p>
            </div>
            <Button variant={highContrast ? "primary" : "outline"} onClick={handleToggleContrast}>
              {highContrast ? "Enabled (✓)" : "Disabled"}
            </Button>
          </div>
        </div>

        {/* Font Scaling Slider (100% to 200%) */}
        <div className={styles.settingItem}>
          <span className={styles.settingTitle}>{t("settings.fontSize")}</span>
          <p className={styles.settingDesc}>
            Enlarge typography smoothly across the application (WCAG 1.4.4 Resize Text).
          </p>
          <div className={styles.sliderRow}>
            <input
              id="slider-font-scale"
              type="range"
              min="1"
              max="2"
              step="0.05"
              value={fontScale}
              onChange={(e) => handleFontScaleChange(parseFloat(e.target.value))}
              className={styles.slider}
              aria-label="Font scale factor"
            />
            <span className={styles.sliderVal}>{Math.round(fontScale * 100)}%</span>
          </div>
        </div>

        {/* Reset / Delete Local Data */}
        <div className={styles.settingItem} style={{ borderBottom: "none" }}>
          <div className={styles.settingHeader}>
            <div>
              <span className={styles.settingTitle}>{t("settings.deleteData")}</span>
              <p className={styles.settingDesc}>
                Deletes all stored household profile data, history, and cache from your browser.
              </p>
            </div>
            <Button variant="danger" onClick={handleClearAll}>
              🗑️ {t("settings.deleteData")}
            </Button>
          </div>
          {toastMessage && (
            <div className={styles.toast} role="status">
              <span>✓</span>
              <span>{toastMessage}</span>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
