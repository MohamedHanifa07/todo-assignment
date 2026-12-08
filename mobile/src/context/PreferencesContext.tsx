import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { LanguageMode } from "../lib/i18n";
import {
  DARK_PALETTE,
  LIGHT_PALETTE,
  type ThemeMode,
  type ThemePalette,
} from "../theme/colors";

interface PreferencesContextValue {
  theme: ThemeMode;
  palette: ThemePalette;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  lang: LanguageMode;
  setLang: (mode: LanguageMode) => void;
  isRTL: boolean;
}

const THEME_STORAGE_KEY = "taskflow-mobile-theme";
const LANG_STORAGE_KEY = "taskflow-mobile-lang";

const PreferencesContext = createContext<PreferencesContextValue | undefined>(
  undefined
);

export function PreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [theme, setThemeState] = useState<ThemeMode>("dark");
  const [lang, setLangState] = useState<LanguageMode>("en");

  useEffect(() => {
    let active = true;
    Promise.all([
      AsyncStorage.getItem(THEME_STORAGE_KEY),
      AsyncStorage.getItem(LANG_STORAGE_KEY),
    ])
      .then(([savedTheme, savedLang]) => {
        if (!active) return;
        if (savedTheme === "dark" || savedTheme === "light") {
          setThemeState(savedTheme);
        }
        if (savedLang === "en" || savedLang === "ar") {
          setLangState(savedLang);
        }
      })
      .catch(() => {
        // Ignore AsyncStorage read errors
      });

    return () => {
      active = false;
    };
  }, []);

  const setTheme = useCallback((mode: ThemeMode) => {
    setThemeState(mode);
    AsyncStorage.setItem(THEME_STORAGE_KEY, mode).catch(() => undefined);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: ThemeMode = prev === "dark" ? "light" : "dark";
      AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch(() => undefined);
      return next;
    });
  }, []);

  const setLang = useCallback((mode: LanguageMode) => {
    setLangState(mode);
    AsyncStorage.setItem(LANG_STORAGE_KEY, mode).catch(() => undefined);
  }, []);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      theme,
      palette: theme === "dark" ? DARK_PALETTE : LIGHT_PALETTE,
      toggleTheme,
      setTheme,
      lang,
      setLang,
      isRTL: lang === "ar",
    }),
    [theme, toggleTheme, setTheme, lang, setLang]
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("usePreferences must be used inside a PreferencesProvider");
  }
  return ctx;
}
