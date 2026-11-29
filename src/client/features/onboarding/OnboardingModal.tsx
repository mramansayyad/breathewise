import React, { useState } from "react";
import type { HouseholdProfile } from "@shared/types.js";
import { Modal } from "../../components/Modal.js";
import { Button } from "../../components/Button.js";
import { useI18n } from "../../i18n/index.js";
import styles from "./OnboardingModal.module.css";

export const PRESET_PROFILES: Record<string, HouseholdProfile> = {
  toddler: {
    members: { under5: 1, age6to17: 0, adults: 2, age65plus: 0, pregnant: false },
    sensitivities: { respiratory: false, heart: false },
    commute: { mode: "car", kmOneWay: 8, daysPerWeek: 5, canWfh: true },
    cooking: { fuel: "lpg", hasExhaust: true },
    heating: { mode: "electric" },
    home: { purifier: { cadrM3h: 250 }, bedroomAreaM2: 15, ceilingM: 3, windowsSealable: true },
    habits: { outdoorExercise: "none", incenseOrCoils: false, indoorSmoking: false },
  },
  elderly: {
    members: { under5: 0, age6to17: 0, adults: 2, age65plus: 2, pregnant: false },
    sensitivities: { respiratory: true, heart: true },
    commute: { mode: "wfh", kmOneWay: 0, daysPerWeek: 0, canWfh: true },
    cooking: { fuel: "png", hasExhaust: true },
    heating: { mode: "electric" },
    home: { purifier: { cadrM3h: 300 }, bedroomAreaM2: 18, ceilingM: 3, windowsSealable: true },
    habits: { outdoorExercise: "morning", incenseOrCoils: false, indoorSmoking: false },
  },
  commuter: {
    members: { under5: 0, age6to17: 0, adults: 1, age65plus: 0, pregnant: false },
    sensitivities: { respiratory: false, heart: false },
    commute: { mode: "two-wheeler", kmOneWay: 14, daysPerWeek: 5, canWfh: false },
    cooking: { fuel: "lpg", hasExhaust: true },
    heating: { mode: "none" },
    home: { bedroomAreaM2: 12, ceilingM: 3, windowsSealable: false },
    habits: { outdoorExercise: "evening", incenseOrCoils: true, indoorSmoking: false },
  },
  outdoor: {
    members: { under5: 0, age6to17: 0, adults: 1, age65plus: 0, pregnant: false },
    sensitivities: { respiratory: false, heart: false },
    commute: { mode: "walk", kmOneWay: 3, daysPerWeek: 6, canWfh: false },
    cooking: { fuel: "biomass", hasExhaust: false },
    heating: { mode: "coal-or-wood" },
    home: { bedroomAreaM2: 10, ceilingM: 3, windowsSealable: false },
    habits: { outdoorExercise: "morning", incenseOrCoils: true, indoorSmoking: false },
  },
};

export interface OnboardingModalProps {
  isOpen: boolean;
  onSelectProfile: (profile: HouseholdProfile) => void;
  onClose: () => void;
}

export function OnboardingModal({
  isOpen,
  onSelectProfile,
  onClose,
}: OnboardingModalProps): React.JSX.Element {
  const [selectedKey, setSelectedKey] = useState<string>("toddler");
  const { t } = useI18n();

  const handleConfirm = (): void => {
    const profile = PRESET_PROFILES[selectedKey] ?? PRESET_PROFILES.toddler;
    if (profile) {
      onSelectProfile(profile);
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("onboarding.title")}
      footer={
        <Button variant="primary" size="lg" onClick={handleConfirm}>
          {t("onboarding.startAction")}
        </Button>
      }
    >
      <div className={styles.container}>
        <p className={styles.description}>{t("onboarding.description")}</p>

        <div className={styles.presetGrid} role="radiogroup" aria-label="Household Profile Presets">
          <div
            className={`${styles.presetCard ?? ""} ${selectedKey === "toddler" ? (styles.presetCardSelected ?? "") : ""}`}
            onClick={() => setSelectedKey("toddler")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedKey("toddler");
              }
            }}
            tabIndex={0}
            role="radio"
            aria-checked={selectedKey === "toddler"}
          >
            <div className={styles.presetTitle}>
              <span>👶 {t("onboarding.presetToddler")}</span>
              {selectedKey === "toddler" && <span className={styles.badge}>✓ Selected</span>}
            </div>
            <p className={styles.presetDesc}>{t("onboarding.presetToddlerDesc")}</p>
          </div>

          <div
            className={`${styles.presetCard ?? ""} ${selectedKey === "elderly" ? (styles.presetCardSelected ?? "") : ""}`}
            onClick={() => setSelectedKey("elderly")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedKey("elderly");
              }
            }}
            tabIndex={0}
            role="radio"
            aria-checked={selectedKey === "elderly"}
          >
            <div className={styles.presetTitle}>
              <span>👵 {t("onboarding.presetElderly")}</span>
              {selectedKey === "elderly" && <span className={styles.badge}>✓ Selected</span>}
            </div>
            <p className={styles.presetDesc}>{t("onboarding.presetElderlyDesc")}</p>
          </div>

          <div
            className={`${styles.presetCard ?? ""} ${selectedKey === "commuter" ? (styles.presetCardSelected ?? "") : ""}`}
            onClick={() => setSelectedKey("commuter")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedKey("commuter");
              }
            }}
            tabIndex={0}
            role="radio"
            aria-checked={selectedKey === "commuter"}
          >
            <div className={styles.presetTitle}>
              <span>🛵 {t("onboarding.presetCommuter")}</span>
              {selectedKey === "commuter" && <span className={styles.badge}>✓ Selected</span>}
            </div>
            <p className={styles.presetDesc}>{t("onboarding.presetCommuterDesc")}</p>
          </div>

          <div
            className={`${styles.presetCard ?? ""} ${selectedKey === "outdoor" ? (styles.presetCardSelected ?? "") : ""}`}
            onClick={() => setSelectedKey("outdoor")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedKey("outdoor");
              }
            }}
            tabIndex={0}
            role="radio"
            aria-checked={selectedKey === "outdoor"}
          >
            <div className={styles.presetTitle}>
              <span>🏗️ {t("onboarding.presetOutdoor")}</span>
              {selectedKey === "outdoor" && <span className={styles.badge}>✓ Selected</span>}
            </div>
            <p className={styles.presetDesc}>{t("onboarding.presetOutdoorDesc")}</p>
          </div>
        </div>
      </div>
    </Modal>
  );
}
