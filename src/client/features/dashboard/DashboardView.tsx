import React from "react";
import type { AirSnapshot, CleanestWindow } from "@shared/types.js";
import { Card } from "../../components/Card.js";
import { Badge, type BadgeVariant } from "../../components/Badge.js";
import { AqiChart } from "../../components/AqiChart.js";
import { useI18n } from "../../i18n/index.js";
import styles from "./DashboardView.module.css";

export interface DashboardViewProps {
  air: AirSnapshot;
  bestWindow?: CleanestWindow | undefined;
  attribution?: string | undefined;
}

export function DashboardView({
  air,
  bestWindow,
  attribution,
}: DashboardViewProps): React.JSX.Element {
  const { t } = useI18n();

  const getCategoryVariant = (cat: string): BadgeVariant => {
    const c = cat.toLowerCase();
    if (c.includes("good")) return "good";
    if (c.includes("satisfactory")) return "satisfactory";
    if (c.includes("very poor") || c.includes("very unhealthy")) return "veryPoor";
    if (c.includes("severe") || c.includes("hazardous")) return "severe";
    if (c.includes("poor") || c.includes("unhealthy")) return "poor";
    return "moderate";
  };

  const categoryVariant = getCategoryVariant(air.current.category);

  return (
    <div className={styles.dashboardGrid}>
      {/* Top Hero Row */}
      <div className={styles.heroRow}>
        <Card
          header={
            <div>
              <h2>{air.location.name}</h2>
              <p className={styles.metaText}>
                {t("app.lastUpdated")}:{" "}
                {new Date(air.fetchedAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
          }
        >
          <div className={styles.aqiDisplay}>
            <div className={styles.aqiValue}>{air.current.aqi}</div>
            <div className={styles.aqiDetails}>
              <Badge variant={categoryVariant} size="lg">
                {air.current.category}
              </Badge>
              <span className={styles.metaText}>
                {t("aqi.dominant")}: {air.current.dominantPollutant.toUpperCase()}
              </span>
            </div>
          </div>
          <p className={styles.metaText}>{attribution || t("app.liveDataAttribution")}</p>
        </Card>

        {/* Cleanest Outdoor Window */}
        <Card className={styles.windowCard} header={<h3>{t("window.title")}</h3>}>
          {bestWindow ? (
            <div>
              <div className={styles.windowTime}>
                {bestWindow.isClean ? "✓ " : "⚠️ "}
                {bestWindow.start} – {bestWindow.end}
              </div>
              <p className={styles.windowNotice}>{bestWindow.recommendation}</p>
              {!bestWindow.isClean && (
                <p className={`${styles.windowNotice ?? ""} ${styles.metaText ?? ""}`}>
                  {t("window.inversionWarning")}
                </p>
              )}
            </div>
          ) : (
            <p className={styles.windowNotice}>{t("window.stayIndoors")}</p>
          )}
        </Card>
      </div>

      {/* Pollutant Concentrations Grid */}
      <Card header={<h3>Current Pollutants (Concentration)</h3>}>
        <div className={styles.pollutantsGrid}>
          <div className={styles.pollutantItem}>
            <span className={styles.pollutantName}>PM2.5</span>
            <span className={styles.pollutantValue}>{Math.round(air.current.pollutants.pm25)}</span>
            <span className={styles.pollutantUnit}>µg/m³</span>
          </div>

          <div className={styles.pollutantItem}>
            <span className={styles.pollutantName}>PM10</span>
            <span className={styles.pollutantValue}>{Math.round(air.current.pollutants.pm10)}</span>
            <span className={styles.pollutantUnit}>µg/m³</span>
          </div>

          {air.current.pollutants.no2 !== undefined && (
            <div className={styles.pollutantItem}>
              <span className={styles.pollutantName}>NO2</span>
              <span className={styles.pollutantValue}>
                {Math.round(air.current.pollutants.no2)}
              </span>
              <span className={styles.pollutantUnit}>µg/m³</span>
            </div>
          )}

          {air.current.pollutants.o3 !== undefined && (
            <div className={styles.pollutantItem}>
              <span className={styles.pollutantName}>O3</span>
              <span className={styles.pollutantValue}>{Math.round(air.current.pollutants.o3)}</span>
              <span className={styles.pollutantUnit}>µg/m³</span>
            </div>
          )}

          {air.current.pollutants.co !== undefined && (
            <div className={styles.pollutantItem}>
              <span className={styles.pollutantName}>CO</span>
              <span className={styles.pollutantValue}>{Math.round(air.current.pollutants.co)}</span>
              <span className={styles.pollutantUnit}>µg/m³</span>
            </div>
          )}

          {air.current.pollutants.so2 !== undefined && (
            <div className={styles.pollutantItem}>
              <span className={styles.pollutantName}>SO2</span>
              <span className={styles.pollutantValue}>
                {Math.round(air.current.pollutants.so2)}
              </span>
              <span className={styles.pollutantUnit}>µg/m³</span>
            </div>
          )}
        </div>
      </Card>

      {/* 24-Hour Forecast Chart & Table */}
      <Card>
        <AqiChart hourly={air.hourly} />
      </Card>
    </div>
  );
}
