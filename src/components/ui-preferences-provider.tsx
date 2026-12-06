"use client";

import * as React from "react";

export type LanguageMode = "en" | "ar";

interface UIPreferencesContextValue {
  lang: LanguageMode;
  setLang: (value: LanguageMode) => void;
  toggleLang: () => void;
  dir: "ltr" | "rtl";
  mounted: boolean;
}

const UIPreferencesContext = React.createContext<
  UIPreferencesContextValue | undefined
>(undefined);

const LANG_STORAGE_KEY = "taskflow-language-mode";

export function UIPreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [lang, setLangState] = React.useState<LanguageMode>("en");
  const [mounted, setMounted] = React.useState<boolean>(false);

  React.useEffect(() => {
    try {
      const savedLang = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (savedLang === "ar" || savedLang === "en") {
        setLangState(savedLang);
      }
    } catch {
      // Ignore storage access failures in restricted environments
    }
    setMounted(true);
  }, []);

  React.useEffect(() => {
    const dir = lang === "ar" ? "rtl" : "ltr";
    document.documentElement.dir = dir;
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = React.useCallback((value: LanguageMode) => {
    setLangState(value);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, value);
    } catch {
      // ignore
    }
  }, []);

  const toggleLang = React.useCallback(() => {
    setLangState((prev) => {
      const next: LanguageMode = prev === "en" ? "ar" : "en";
      try {
        window.localStorage.setItem(LANG_STORAGE_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const value = React.useMemo<UIPreferencesContextValue>(
    () => ({
      lang,
      setLang,
      toggleLang,
      dir: lang === "ar" ? "rtl" : "ltr",
      mounted,
    }),
    [lang, setLang, toggleLang, mounted]
  );

  return (
    <UIPreferencesContext.Provider value={value}>
      {children}
    </UIPreferencesContext.Provider>
  );
}

export function useUIPreferences(): UIPreferencesContextValue {
  const ctx = React.useContext(UIPreferencesContext);
  if (!ctx) {
    throw new Error(
      "useUIPreferences must be used within a UIPreferencesProvider."
    );
  }
  return ctx;
}
