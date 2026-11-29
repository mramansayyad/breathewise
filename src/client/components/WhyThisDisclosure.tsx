import React, { useState, useId } from "react";
import type { CostBand, PriorityLevel, EffortLevel } from "@shared/types.js";
import { useI18n } from "../i18n/index.js";
import styles from "./WhyThisDisclosure.module.css";

export interface WhyThisDisclosureProps {
  ruleId: string;
  triggers: string[];
  priority?: PriorityLevel;
  effort?: EffortLevel;
  costBand?: CostBand;
  className?: string;
}

export function WhyThisDisclosure({
  ruleId,
  triggers,
  priority,
  effort,
  costBand,
  className = "",
}: WhyThisDisclosureProps): React.JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const contentId = useId();
  const { t } = useI18n();

  return (
    <div className={`${styles.container ?? ""} ${className}`.trim()}>
      <button
        type="button"
        className={styles.toggleButton}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls={contentId}
      >
        <span
          className={`${styles.icon ?? ""} ${isOpen ? (styles.iconRotated ?? "") : ""}`}
          aria-hidden="true"
        >
          ▶
        </span>
        <span>{t("plan.whySeeingThis")}</span>
      </button>

      {isOpen && (
        <div id={contentId} className={styles.content}>
          <div className={styles.metaRow}>
            <div className={styles.metaItem}>
              <span className={styles.label}>{t("plan.ruleId")}:</span>
              <code>{ruleId}</code>
            </div>
            {priority && (
              <div className={styles.metaItem}>
                <span className={styles.label}>{t("plan.priority")}:</span>
                <span>{priority}</span>
              </div>
            )}
            {effort && (
              <div className={styles.metaItem}>
                <span className={styles.label}>{t("plan.effort")}:</span>
                <span>{effort}</span>
              </div>
            )}
            {costBand && (
              <div className={styles.metaItem}>
                <span className={styles.label}>{t("plan.cost")}:</span>
                <span>{costBand === "free" ? "₹0 (Free)" : `₹ (${costBand})`}</span>
              </div>
            )}
          </div>

          <div>
            <span className={styles.label}>{t("plan.triggers")}:</span>
            <ul className={styles.triggerList}>
              {triggers.map((trigger, idx) => (
                <li key={idx} className={styles.triggerItem}>
                  {trigger}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
