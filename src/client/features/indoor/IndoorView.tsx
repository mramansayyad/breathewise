import React, { useState } from "react";
import { Card } from "../../components/Card.js";
import { Badge } from "../../components/Badge.js";
import { useI18n } from "../../i18n/index.js";
import styles from "./IndoorView.module.css";

export function IndoorView(): React.JSX.Element {
  const [area, setArea] = useState<number>(15);
  const [height, setHeight] = useState<number>(3);
  const [cadr, setCadr] = useState<number>(250);
  const { t } = useI18n();

  const volumeM3 = Math.max(1, area * height);
  const ach = Math.round((cadr / volumeM3) * 10) / 10;
  const isAchSufficient = ach >= 4.5;

  return (
    <div className={styles.container}>
      {/* Purifier Clean Room Calculator */}
      <Card header={<h2>{t("indoor.calculatorTitle")}</h2>}>
        <p style={{ color: "var(--color-text-secondary)" }}>
          An effective bedroom &quot;clean room&quot; requires at least 4.5 to 5 Air Changes per
          Hour (ACH) during severe winter smog episodes to maintain sub-15 µg/m³ indoor air.
        </p>

        <div className={styles.calcInputs}>
          <div className={styles.inputGroup}>
            <label htmlFor="input-area" className={styles.label}>
              {t("indoor.roomArea")}
            </label>
            <input
              id="input-area"
              type="number"
              min="5"
              max="100"
              value={area}
              onChange={(e) => setArea(Number(e.target.value) || 0)}
              className={styles.input}
            />
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="input-height" className={styles.label}>
              {t("indoor.ceilingHeight")}
            </label>
            <input
              id="input-height"
              type="number"
              min="2"
              max="6"
              step="0.1"
              value={height}
              onChange={(e) => setHeight(Number(e.target.value) || 0)}
              className={styles.input}
            />
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="input-cadr" className={styles.label}>
              {t("indoor.purifierCadr")}
            </label>
            <input
              id="input-cadr"
              type="number"
              min="50"
              max="1200"
              step="10"
              value={cadr}
              onChange={(e) => setCadr(Number(e.target.value) || 0)}
              className={styles.input}
            />
          </div>
        </div>

        <div className={styles.resultBox}>
          <div>
            <div className={styles.label}>{t("indoor.calculatedAch")}</div>
            <div className={styles.achValue}>{ach} ACH</div>
          </div>
          <Badge variant={isAchSufficient ? "success" : "warning"} size="md">
            {isAchSufficient ? t("indoor.achTargetMet") : t("indoor.achTargetNotMet")}
          </Badge>
        </div>
      </Card>

      {/* Corsi-Rosenthal Box Fan DIY Guide */}
      <Card header={<h3>🛠️ {t("indoor.diyTitle")}</h3>}>
        <p style={{ color: "var(--color-text-secondary)" }}>{t("indoor.diyDesc")}</p>

        <div className={styles.stepsList}>
          <div className={styles.stepItem}>
            <div className={styles.stepNumber}>1</div>
            <div className={styles.stepText}>
              Tape four 20&quot; × 20&quot; MERV 13 furnace filters into a square cube with arrow
              indicators pointing inwards.
            </div>
          </div>

          <div className={styles.stepItem}>
            <div className={styles.stepNumber}>2</div>
            <div className={styles.stepText}>
              Seal a 20&quot; × 20&quot; cardboard base to the bottom of the cube with duct tape to
              prevent floor leaks.
            </div>
          </div>

          <div className={styles.stepItem}>
            <div className={styles.stepNumber}>3</div>
            <div className={styles.stepText}>
              Cut a round cardboard shroud with a 15-inch opening and tape it on top of the 20-inch
              box fan to eliminate blade vortex backflow (boosts CADR by ~40%).
            </div>
          </div>

          <div className={styles.stepItem}>
            <div className={styles.stepNumber}>4</div>
            <div className={styles.stepText}>
              Place the fan on top of the filter cube blowing air UPWARDS. Seal all remaining seams
              with duct tape.
            </div>
          </div>
        </div>

        <div className={styles.safetyNotice}>
          <span>⚡</span>
          <span>{t("indoor.diySafety")}</span>
        </div>
      </Card>

      {/* Smog Ventilation Rules */}
      <Card header={<h3>🌬️ {t("indoor.ventilationTitle")}</h3>}>
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div>
            <h4 style={{ color: "var(--color-primary)", fontWeight: 700 }}>
              {t("indoor.purgeRule")}
            </h4>
            <p style={{ color: "var(--color-text-secondary)", fontSize: "var(--font-size-sm)" }}>
              Never keep windows cracked open all morning during winter inversions. Purge stale
              indoor air for 10-15 minutes at midday when atmospheric mixing is highest, then reseal
              and resume air purification.
            </p>
          </div>

          <div>
            <h4 style={{ color: "var(--color-primary)", fontWeight: 700 }}>
              {t("indoor.exhaustRule")}
            </h4>
            <p style={{ color: "var(--color-text-secondary)", fontSize: "var(--font-size-sm)" }}>
              Cooking on LPG or induction produces moisture, ultrafine particles, and nitrogen
              dioxide. Always run the kitchen range hood with outdoor vent or kitchen exhaust during
              and 10 minutes after cooking.
            </p>
          </div>

          <div className={styles.safetyNotice}>
            <span>⚠️</span>
            <span>{t("indoor.combustionWarning")}</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
