import React, { useState, useEffect, useMemo, useCallback } from "react";
import type {
  AirSnapshot,
  HouseholdProfile,
  AssistantPlan,
  AiPlanNarrative,
  UserContext,
} from "@shared/types.js";
import { generateAssistantPlan } from "@shared/engine/index.js";
import { SkipLink } from "./components/SkipLink.js";
import { Button } from "./components/Button.js";
import { OnboardingModal, PRESET_PROFILES } from "./features/onboarding/OnboardingModal.js";
import { DashboardView } from "./features/dashboard/DashboardView.js";
import { PlanView } from "./features/plan/PlanView.js";
import { IndoorView } from "./features/indoor/IndoorView.js";
import { AlternativesView } from "./features/alternatives/AlternativesView.js";
import { ImpactView } from "./features/impact/ImpactView.js";
import { CommunityView } from "./features/community/CommunityView.js";
import { SettingsView } from "./features/settings/SettingsView.js";
import { ChatDrawer } from "./features/chat/ChatDrawer.js";
import { useI18n, type Language } from "./i18n/index.js";
import styles from "./App.module.css";

const STORAGE_PROFILE_KEY = "breathewise_profile";

const INITIAL_AIR_SNAPSHOT: AirSnapshot = {
  location: { lat: 28.61, lng: 77.23, name: "Delhi, India", timezone: "Asia/Kolkata" },
  current: {
    aqi: 382,
    category: "Severe",
    indexName: "India NAQI",
    dominantPollutant: "pm25",
    pollutants: { pm25: 282, pm10: 425, no2: 88, o3: 45, co: 1950, so2: 24 },
  },
  hourly: Array.from({ length: 24 }, (_, i) => ({
    time: new Date(Date.now() + i * 3600000).toISOString(),
    pm25: Math.round(282 * (1 - 0.25 * Math.sin((i / 24) * 2 * Math.PI))),
    aqi: Math.round(382 * (1 - 0.25 * Math.sin((i / 24) * 2 * Math.PI))),
  })),
  source: "fixture",
  fetchedAt: new Date().toISOString(),
};

type ActiveTab =
  "dashboard" | "plan" | "indoor" | "alternatives" | "impact" | "community" | "settings";

export function App(): React.JSX.Element {
  const { language, setLanguage, t } = useI18n();

  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");
  const [profile, setProfile] = useState<HouseholdProfile>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(STORAGE_PROFILE_KEY);
      if (saved) {
        try {
          return JSON.parse(saved) as HouseholdProfile;
        } catch {
          // ignore corrupted data
        }
      }
    }
    const fallbackProfile: HouseholdProfile = {
      members: { under5: 1, age6to17: 0, adults: 2, age65plus: 0, pregnant: false },
      sensitivities: { respiratory: false, heart: false },
      commute: { mode: "car", kmOneWay: 8, daysPerWeek: 5, canWfh: true },
      cooking: { fuel: "lpg", hasExhaust: true },
      heating: { mode: "none" },
      home: { bedroomAreaM2: 15, ceilingM: 3, windowsSealable: true },
      habits: { outdoorExercise: "morning", incenseOrCoils: false, indoorSmoking: false },
    };
    return PRESET_PROFILES.toddler ?? fallbackProfile;
  });

  const [air, setAir] = useState<AirSnapshot>(INITIAL_AIR_SNAPSHOT);
  const [citySearch, setCitySearch] = useState<string>("");
  const [isSearchingCity, setIsSearchingCity] = useState<boolean>(false);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return !localStorage.getItem(STORAGE_PROFILE_KEY);
    }
    return false;
  });
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  const [narrative, setNarrative] = useState<AiPlanNarrative | undefined>(undefined);

  // Synchronous client-side decision plan generation
  const userContext: UserContext = useMemo(
    () => ({
      air,
      profile,
      now: new Date().toISOString(),
      timezone: air.location.timezone,
    }),
    [air, profile]
  );

  const plan: AssistantPlan = useMemo(() => {
    return generateAssistantPlan(userContext);
  }, [userContext]);

  // Load air quality from server API
  const fetchLiveAir = useCallback(async (lat: number, lng: number): Promise<void> => {
    try {
      const res = await fetch(`/api/air?lat=${lat}&lng=${lng}`);
      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          setAir(json.data);
        }
      }
    } catch {
      // Retain offline fixture snapshot
    }
  }, []);

  // Request narrative from server
  const fetchServerPlanNarrative = useCallback(
    async (ctx: UserContext, lang: Language): Promise<void> => {
      try {
        const res = await fetch("/api/plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ context: ctx, language: lang }),
        });
        if (res.ok) {
          const json = await res.json();
          if (json.narrative) {
            setNarrative(json.narrative);
          }
        }
      } catch {
        // Fallback
      }
    },
    []
  );

  useEffect(() => {
    void fetchLiveAir(air.location.lat, air.location.lng);
  }, [fetchLiveAir, air.location.lat, air.location.lng]);

  useEffect(() => {
    void fetchServerPlanNarrative(userContext, language);
  }, [fetchServerPlanNarrative, userContext, language]);

  const handleSelectProfile = (newProfile: HouseholdProfile): void => {
    setProfile(newProfile);
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(newProfile));
    }
  };

  const handleCitySearch = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    const query = citySearch.trim();
    if (query.length < 2 || isSearchingCity) return;

    setIsSearchingCity(true);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
      if (res.ok) {
        const json = await res.json();
        const results = json.data;
        if (Array.isArray(results) && results.length > 0) {
          const match = results[0];
          await fetchLiveAir(match.lat, match.lng);
          setCitySearch("");
        }
      }
    } catch {
      // Keep current location
    } finally {
      setIsSearchingCity(false);
    }
  };

  return (
    <div className={styles.appWrapper}>
      <SkipLink />

      {/* Header */}
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <a
            href="#main-content"
            className={styles.brand}
            onClick={() => setActiveTab("dashboard")}
          >
            <svg viewBox="0 0 32 32" className={styles.logo} aria-hidden="true" fill="none">
              <circle cx="16" cy="16" r="15" fill="#0f172a" stroke="#10b981" strokeWidth="2" />
              <path
                d="M7 16c2.5-3 6.5-3 9 0s6.5 3 9 0"
                stroke="#38bdf8"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d="M9 11c2-2 5-2 7 0s5 2 7 0"
                stroke="#34d399"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <div className={styles.brandText}>
              <span className={styles.brandTitle}>{t("app.title")}</span>
              <span className={styles.brandSubtitle}>{t("app.subtitle")}</span>
            </div>
          </a>

          <div className={styles.headerControls}>
            {/* City Search */}
            <form onSubmit={handleCitySearch} className={styles.citySearchForm}>
              <input
                type="text"
                placeholder="Search city..."
                value={citySearch}
                onChange={(e) => setCitySearch(e.target.value)}
                className={styles.cityInput}
                aria-label="Search city for air quality"
                disabled={isSearchingCity}
              />
            </form>

            {/* Language Switch */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLanguage(language === "en" ? "hi" : "en")}
              aria-label={`Switch language to ${language === "en" ? "Hindi" : "English"}`}
            >
              {language === "en" ? "हिन्दी" : "English"}
            </Button>

            {/* Ask AI Button */}
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsChatOpen(true)}
              aria-label="Open chat assistant"
            >
              💬 {t("nav.chat")}
            </Button>
          </div>
        </div>

        {/* Tab Navigation */}
        <nav className={styles.navBar} aria-label="Main Navigation">
          <div className={styles.navContent}>
            <button
              type="button"
              className={`${styles.navTab ?? ""} ${activeTab === "dashboard" ? (styles.navTabActive ?? "") : ""}`}
              onClick={() => setActiveTab("dashboard")}
              aria-current={activeTab === "dashboard" ? "page" : undefined}
            >
              📊 {t("nav.dashboard")}
            </button>
            <button
              type="button"
              className={`${styles.navTab ?? ""} ${activeTab === "plan" ? (styles.navTabActive ?? "") : ""}`}
              onClick={() => setActiveTab("plan")}
              aria-current={activeTab === "plan" ? "page" : undefined}
            >
              🗓️ {t("nav.plan")}
            </button>
            <button
              type="button"
              className={`${styles.navTab ?? ""} ${activeTab === "indoor" ? (styles.navTabActive ?? "") : ""}`}
              onClick={() => setActiveTab("indoor")}
              aria-current={activeTab === "indoor" ? "page" : undefined}
            >
              🏠 {t("nav.indoor")}
            </button>
            <button
              type="button"
              className={`${styles.navTab ?? ""} ${activeTab === "alternatives" ? (styles.navTabActive ?? "") : ""}`}
              onClick={() => setActiveTab("alternatives")}
              aria-current={activeTab === "alternatives" ? "page" : undefined}
            >
              🌱 {t("nav.alternatives")}
            </button>
            <button
              type="button"
              className={`${styles.navTab ?? ""} ${activeTab === "impact" ? (styles.navTabActive ?? "") : ""}`}
              onClick={() => setActiveTab("impact")}
              aria-current={activeTab === "impact" ? "page" : undefined}
            >
              📈 {t("nav.impact")}
            </button>
            <button
              type="button"
              className={`${styles.navTab ?? ""} ${activeTab === "community" ? (styles.navTabActive ?? "") : ""}`}
              onClick={() => setActiveTab("community")}
              aria-current={activeTab === "community" ? "page" : undefined}
            >
              🏘️ {t("nav.community")}
            </button>
            <button
              type="button"
              className={`${styles.navTab ?? ""} ${activeTab === "settings" ? (styles.navTabActive ?? "") : ""}`}
              onClick={() => setActiveTab("settings")}
              aria-current={activeTab === "settings" ? "page" : undefined}
            >
              ⚙️ {t("nav.settings")}
            </button>
          </div>
        </nav>
      </header>

      {/* Main Landmark */}
      <main id="main-content" className={styles.mainContent} tabIndex={-1}>
        {activeTab === "dashboard" && <DashboardView air={air} bestWindow={plan.bestWindows[0]} />}
        {activeTab === "plan" && <PlanView plan={plan} narrative={narrative} />}
        {activeTab === "indoor" && <IndoorView />}
        {activeTab === "alternatives" && <AlternativesView />}
        {activeTab === "impact" && <ImpactView profile={profile} air={air} />}
        {activeTab === "community" && <CommunityView air={air} />}
        {activeTab === "settings" && (
          <SettingsView
            onResetData={() => {
              const defaultProf = PRESET_PROFILES.toddler;
              if (defaultProf) setProfile(defaultProf);
              setShowOnboarding(true);
            }}
          />
        )}
      </main>

      {/* Footer Landmark */}
      <footer className={styles.footer}>
        <div className={styles.footerContent}>
          <p>BreatheWise v1.0.0 — GenAI Urban Air Quality & Smog Defense Platform</p>
          <p>
            Offline deterministic fallback active • Zero external chart libraries • WCAG 2.2 AA
            compliant
          </p>
        </div>
      </footer>

      {/* Onboarding Dialog */}
      <OnboardingModal
        isOpen={showOnboarding}
        onSelectProfile={handleSelectProfile}
        onClose={() => setShowOnboarding(false)}
      />

      {/* Chat Drawer */}
      <ChatDrawer isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} context={userContext} />
    </div>
  );
}
