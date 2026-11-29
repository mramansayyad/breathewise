import React, { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import en from "./en.json";
import hi from "./hi.json";

export type Language = "en" | "hi";

interface I18nContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (keyPath: string, replacements?: Record<string, string | number>) => string;
}

const translations: Record<Language, Record<string, unknown>> = { en, hi };

const I18nContext = createContext<I18nContextValue | null>(null);

const STORAGE_KEY = "breathewise_language";

export function I18nProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const [language, setLanguageState] = useState<Language>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(STORAGE_KEY) as Language | null;
      if (saved === "en" || saved === "hi") return saved;
      if (navigator.language && navigator.language.toLowerCase().startsWith("hi")) {
        return "hi";
      }
    }
    return "en";
  });

  const setLanguage = (lang: Language): void => {
    setLanguageState(lang);
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, lang);
      document.documentElement.lang = lang;
    }
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const t = (keyPath: string, replacements?: Record<string, string | number>): string => {
    const keys = keyPath.split(".");
    let current: unknown = translations[language];

    for (const k of keys) {
      if (current && typeof current === "object" && k in current) {
        current = (current as Record<string, unknown>)[k];
      } else {
        // Fallback to English if key missing in target language
        let fallback: unknown = translations.en;
        for (const fk of keys) {
          if (fallback && typeof fallback === "object" && fk in fallback) {
            fallback = (fallback as Record<string, unknown>)[fk];
          } else {
            return keyPath;
          }
        }
        current = fallback;
        break;
      }
    }

    if (typeof current !== "string") {
      return keyPath;
    }

    let text = current;
    if (replacements) {
      for (const [key, val] of Object.entries(replacements)) {
        text = text.replace(new RegExp(`{${key}}`, "g"), String(val));
      }
    }

    return text;
  };

  return (
    <I18nContext.Provider value={{ language, setLanguage, t }}>{children}</I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within an I18nProvider");
  }
  return ctx;
}
