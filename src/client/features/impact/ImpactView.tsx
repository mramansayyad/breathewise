import React, { useState, useMemo } from "react";
import type { HouseholdProfile, AirSnapshot } from "@shared/types.js";
import { simulateImpactWhatIf } from "@shared/impact/emissions.js";
import { Card } from "../../components/Card.js";
import { useI18n } from "../../i18n/index.js";
import styles from "./ImpactView.module.css";

export interface ImpactViewProps {
  profile: HouseholdProfile;
  air: AirSnapshot;
}

export function ImpactView({ profile, air }: ImpactViewProps): React.JSX.Element {
  const [metroDays, setMetroDays] = useState<number>(profile.commute.canWfh ? 3 : 5);
  const [purifierHours, setPurifierHours] = useState<number>(12);
  const [fuelSwap, setFuelSwap] = useState<boolean>(profile.heating.mode === "coal-or-wood");
  const { t } = useI18n();

  const simulation = useMemo(() => {
    return simulateImpactWhatIf(profile, air, {
      metroDaysPerWeek: metroDays,
      purifierHoursPerDay: purifierHours,
      heatingFuelSwap: fuelSwap,
    });
  }, [profile, air, metroDays, purifierHours, fuelSwap]);

  return (
    <div className={styles.container}>
      {/* What-If Interactive Simulator */}
      <Card header={<h2>📊 {t("impact.simulatorTitle")}</h2>}>
        <p style={{ color: "var(--color-text-secondary)" }}>
          Adjust the sliders below to see the quantified reduction in your family&apos;s inhaled
          particulate dose and avoided greenhouse emissions.
        </p>

        <div className={styles.slidersGrid}>
          {/* Metro Commute Days */}
          <div className={styles.sliderGroup}>
            <div className={styles.sliderHeader}>
              <label htmlFor="slider-metro">{t("impact.metroDays")}</label>
              <span className={styles.sliderValue}>{metroDays} days/week</span>
            </div>
            <input
              id="slider-metro"
              type="range"
              min="0"
              max="7"
              value={metroDays}
              onChange={(e) => setMetroDays(Number(e.target.value))}
              className={styles.slider}
            />
          </div>

          {/* Purifier Run Hours */}
          <div className={styles.sliderGroup}>
            <div className={styles.sliderHeader}>
              <label htmlFor="slider-purifier">{t("impact.purifierHours")}</label>
              <span className={styles.sliderValue}>{purifierHours} hours/day</span>
            </div>
            <input
              id="slider-purifier"
              type="range"
              min="0"
              max="24"
              value={purifierHours}
              onChange={(e) => setPurifierHours(Number(e.target.value))}
              className={styles.slider}
            />
          </div>

          {/* Fuel Swap Toggle */}
          <div className={styles.toggleRow}>
            <label
              htmlFor="checkbox-fuel"
              style={{ fontWeight: 600, color: "var(--color-text-primary)", cursor: "pointer" }}
            >
              {t("impact.fuelSwap")}
            </label>
            <input
              id="checkbox-fuel"
              type="checkbox"
              checked={fuelSwap}
              onChange={(e) => setFuelSwap(e.target.checked)}
              className={styles.checkbox}
            />
          </div>
        </div>

        {/* Quantified Metric Cards */}
        <div className={styles.metricsGrid}>
          <div className={styles.metricCard}>
            <div className={styles.metricValue}>{simulation.pm25ExposureReductionPct}%</div>
            <div className={styles.metricLabel}>{t("impact.exposureReduction")}</div>
          </div>

          <div className={styles.metricCard}>
            <div className={styles.metricValue}>{simulation.avoidedCo2eKgPerWeek} kg</div>
            <div className={styles.metricLabel}>{t("impact.co2eAvoided")}</div>
          </div>

          <div className={styles.metricCard}>
            <div className={styles.metricValue}>{simulation.avoidedNoxGramsPerWeek} g</div>
            <div className={styles.metricLabel}>{t("impact.noxAvoided")}</div>
          </div>
        </div>

        {/* Scientific Explanation */}
        <div className={styles.explanationBox}>
          <strong
            style={{ display: "block", marginBottom: "6px", color: "var(--color-text-primary)" }}
          >
            {t("impact.explanation")}:
          </strong>
          {simulation.plainLanguageExplanation}
        </div>
      </Card>

      {/* Weekly Ledger Card */}
      <Card header={<h3>📜 {t("impact.ledgerTitle")}</h3>}>
        <div className={styles.ledgerRow}>
          <span>Weekly Metro Commute Shift (5 days)</span>
          <strong style={{ color: "var(--color-primary)" }}>15.4 kg CO2e avoided</strong>
        </div>
        <div className={styles.ledgerRow}>
          <span>Bedroom Overnight Clean Room (12 hrs/day)</span>
          <strong style={{ color: "var(--color-primary)" }}>~75% PM2.5 inhaled reduction</strong>
        </div>
        <div className={styles.ledgerRow}>
          <span>Zero Incense / Mosquito Coil Burning</span>
          <strong style={{ color: "var(--color-primary)" }}>
            Avoids ~150 cigarette equivalents/wk
          </strong>
        </div>
      </Card>
    </div>
  );
}
