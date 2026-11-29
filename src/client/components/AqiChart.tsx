import React, { useState, useId } from "react";
import type { HourlyPoint } from "@shared/types.js";
import { useI18n } from "../i18n/index.js";
import styles from "./AqiChart.module.css";

export interface AqiChartProps {
  hourly: HourlyPoint[];
  title?: string;
  className?: string;
}

export function AqiChart({ hourly, title, className = "" }: AqiChartProps): React.JSX.Element {
  const [showTable, setShowTable] = useState(false);
  const chartTitleId = useId();
  const chartDescId = useId();
  const { t } = useI18n();

  const displayPoints = hourly.slice(0, 24);

  // SVG Geometry Constants
  const svgWidth = 800;
  const svgHeight = 220;
  const padLeft = 50;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 40;
  const plotWidth = svgWidth - padLeft - padRight;
  const plotHeight = svgHeight - padTop - padBottom;

  const maxVal = Math.max(250, ...displayPoints.map((p) => p.pm25));

  const minVal = Math.min(...displayPoints.map((p) => p.pm25), maxVal);

  // Coordinate mapping functions
  const getX = (idx: number): number => {
    if (displayPoints.length <= 1) return padLeft;
    return padLeft + (idx / (displayPoints.length - 1)) * plotWidth;
  };

  const getY = (val: number): number => {
    const clamped = Math.max(0, Math.min(maxVal, val));
    return padTop + plotHeight - (clamped / maxVal) * plotHeight;
  };

  // Build SVG path
  const pathD = displayPoints.reduce((acc, point, idx) => {
    const x = getX(idx);
    const y = getY(point.pm25);
    return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
  }, "");

  // Area path for gradient fill
  const areaD =
    displayPoints.length > 0
      ? `${pathD} L ${getX(displayPoints.length - 1)} ${padTop + plotHeight} L ${padLeft} ${padTop + plotHeight} Z`
      : "";

  const chartTitle = title || t("aqi.hourlyForecast");
  const chartSummary = `24-hour PM2.5 smog curve ranging from a low of ${Math.round(minVal)} µg/m³ to a peak of ${Math.round(maxVal)} µg/m³.`;

  return (
    <div className={`${styles.chartContainer ?? ""} ${className}`.trim()}>
      <div className={styles.chartToolbar}>
        <h3 id={chartTitleId} className={styles.title}>
          {chartTitle}
        </h3>
        <button
          type="button"
          className={styles.toggleBtn}
          onClick={() => setShowTable((prev) => !prev)}
          aria-expanded={showTable}
        >
          {showTable ? t("aqi.showChart") : t("aqi.showTable")}
        </button>
      </div>

      {showTable ? (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <caption>
              {chartTitle} — {chartSummary}
            </caption>
            <thead>
              <tr>
                <th scope="col">{t("aqi.time")}</th>
                <th scope="col">PM2.5 (µg/m³)</th>
                <th scope="col">AQI</th>
                <th scope="col">{t("aqi.level")}</th>
              </tr>
            </thead>
            <tbody>
              {displayPoints.map((point, idx) => {
                const date = new Date(point.time);
                const timeLabel = isNaN(date.getTime())
                  ? point.time
                  : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
                const category =
                  point.aqi > 400
                    ? "Severe"
                    : point.aqi > 300
                      ? "Very Poor"
                      : point.aqi > 200
                        ? "Poor"
                        : point.aqi > 100
                          ? "Moderate"
                          : point.aqi > 50
                            ? "Satisfactory"
                            : "Good";
                return (
                  <tr key={idx}>
                    <td>{timeLabel}</td>
                    <td>{Math.round(point.pm25)}</td>
                    <td>{point.aqi}</td>
                    <td>{category}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={styles.svgWrapper}>
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className={styles.svg}
            role="img"
            aria-labelledby={`${chartTitleId} ${chartDescId}`}
          >
            <title id={chartTitleId}>{chartTitle}</title>
            <desc id={chartDescId}>{chartSummary}</desc>

            <defs>
              <linearGradient id="aqiGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ef4444" stopOpacity="0.8" />
                <stop offset="60%" stopColor="#eab308" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.1" />
              </linearGradient>
            </defs>

            {/* Horizontal Gridlines */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const yVal = padTop + plotHeight * (1 - ratio);
              const labelVal = Math.round(maxVal * ratio);
              return (
                <g key={ratio}>
                  <line
                    x1={padLeft}
                    y1={yVal}
                    x2={padLeft + plotWidth}
                    y2={yVal}
                    className={styles.gridLine}
                  />
                  <text x={padLeft - 8} y={yVal + 4} textAnchor="end" className={styles.axisText}>
                    {labelVal}
                  </text>
                </g>
              );
            })}

            {/* Axes */}
            <line
              x1={padLeft}
              y1={padTop}
              x2={padLeft}
              y2={padTop + plotHeight}
              className={styles.axisLine}
            />
            <line
              x1={padLeft}
              y1={padTop + plotHeight}
              x2={padLeft + plotWidth}
              y2={padTop + plotHeight}
              className={styles.axisLine}
            />

            {/* Area and Line Path */}
            {areaD && <path d={areaD} className={styles.chartArea} />}
            {pathD && <path d={pathD} className={styles.chartLine} />}

            {/* Data Points and X Labels (every 4 hours) */}
            {displayPoints.map((point, idx) => {
              const x = getX(idx);
              const y = getY(point.pm25);
              const isStepLabel = idx % 4 === 0 || idx === displayPoints.length - 1;
              const date = new Date(point.time);
              const hourLabel = isNaN(date.getTime())
                ? `${idx}h`
                : date.toLocaleTimeString([], { hour: "numeric" });

              return (
                <g key={idx}>
                  <circle cx={x} cy={y} r={3.5} className={styles.dataPoint}>
                    <title>
                      {hourLabel}: {Math.round(point.pm25)} µg/m³ (AQI {point.aqi})
                    </title>
                  </circle>
                  {isStepLabel && (
                    <text
                      x={x}
                      y={padTop + plotHeight + 18}
                      textAnchor="middle"
                      className={styles.axisText}
                    >
                      {hourLabel}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
}
