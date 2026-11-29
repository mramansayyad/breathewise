import React from "react";
import type { AssistantPlan, AiPlanNarrative } from "@shared/types.js";
import { Card } from "../../components/Card.js";
import { Badge } from "../../components/Badge.js";
import { WhyThisDisclosure } from "../../components/WhyThisDisclosure.js";
import { useI18n } from "../../i18n/index.js";
import styles from "./PlanView.module.css";

export interface PlanViewProps {
  plan: AssistantPlan;
  narrative?: AiPlanNarrative | undefined;
}

export function PlanView({ plan, narrative }: PlanViewProps): React.JSX.Element {
  const { t } = useI18n();

  return (
    <div className={styles.container}>
      {/* Grounded AI / Deterministic Narrative Summary */}
      <Card className={styles.narrativeCard}>
        <div className={styles.itemHeader}>
          <h3>{t("plan.summaryHeading")}</h3>
          <Badge
            variant={
              plan.risk.score >= 80
                ? "severe"
                : plan.risk.score >= 60
                  ? "poor"
                  : plan.risk.score >= 40
                    ? "moderate"
                    : "good"
            }
            size="md"
          >
            {t("plan.riskLevel")}: {plan.risk.score}/100 ({plan.risk.label})
          </Badge>
        </div>

        <p className={styles.summaryText}>
          {narrative?.summary ||
            `Your current air conditions demand proactive measures. Following today's personalized plan provides an estimated ${plan.impacts.pm25ExposureReductionPct}% reduction in particulate exposure.`}
        </p>

        {narrative?.encouragement && (
          <p className={styles.encouragementText}>{narrative.encouragement}</p>
        )}
      </Card>

      {/* Pinned Critical Safety Alerts */}
      {plan.alerts.length > 0 && (
        <div>
          <h3 className={styles.sectionTitle}>
            <span>⚠️</span> {t("plan.urgentAlerts")}
          </h3>
          <div className={styles.alertsList}>
            {plan.alerts.map((alert) => (
              <Card key={alert.id} highlight={alert.severity === "critical" ? "danger" : "warning"}>
                <div className={styles.itemHeader}>
                  <h4 className={styles.itemTitle}>{alert.title}</h4>
                  <Badge variant={alert.severity === "critical" ? "danger" : "warning"}>
                    {alert.severity.toUpperCase()}
                  </Badge>
                </div>

                <p className={styles.itemDescription}>{alert.message}</p>
                <p
                  style={{
                    fontSize: "var(--font-size-sm)",
                    color: "var(--color-primary)",
                    fontWeight: 600,
                  }}
                >
                  Action Needed: {alert.actionNeeded}
                </p>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Daily Routine Actions Timeline */}
      <div>
        <h3 className={styles.sectionTitle}>
          <span>🗓️</span> {t("plan.routineActions")}
        </h3>
        <div className={styles.routineList}>
          {plan.routine.map((item) => (
            <Card key={item.ruleId}>
              <div className={styles.itemHeader}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span className={styles.timeTag}>{item.timing ?? "all-day"}</span>
                  <h4 className={styles.itemTitle}>{item.title}</h4>
                </div>
                <Badge variant={item.priority === "high" ? "warning" : "info"}>
                  {item.priority}
                </Badge>
              </div>

              <p className={styles.itemDescription}>{item.description}</p>

              <WhyThisDisclosure
                ruleId={item.ruleId}
                triggers={item.triggers}
                priority={item.priority}
                effort={item.effort}
                costBand={item.costBand}
              />
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
