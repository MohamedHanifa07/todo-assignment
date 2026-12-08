import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { usePreferences } from "../context/PreferencesContext";
import { COPY } from "../lib/i18n";

export function HeaderControls() {
  const { theme, palette, toggleTheme, lang, setLang } = usePreferences();

  const themeLabel =
    theme === "dark" ? COPY.darkLabel[lang] : COPY.lightLabel[lang];

  return (
    <View style={styles.container}>
      {/* Dark / Light Theme Pill */}
      <TouchableOpacity
        onPress={toggleTheme}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel="Toggle dark and light theme"
        style={[
          styles.themeButton,
          {
            backgroundColor: palette.surfaceMuted,
            borderColor: palette.border,
          },
        ]}
      >
        <Text
          style={[
            styles.themeGlyph,
            {
              color:
                theme === "dark" ? palette.accentText : palette.blueAccent,
            },
          ]}
        >
          {theme === "dark" ? "☾" : "☀"}
        </Text>
        <Text style={[styles.themeText, { color: palette.textPrimary }]}>
          {themeLabel}
        </Text>
      </TouchableOpacity>

      {/* EN | AR Segmented Toggle */}
      <View
        style={[
          styles.langGroup,
          {
            backgroundColor: palette.surfaceMuted,
            borderColor: palette.border,
          },
        ]}
      >
        <TouchableOpacity
          onPress={() => setLang("en")}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityState={{ selected: lang === "en" }}
          style={[
            styles.langOption,
            lang === "en" && { backgroundColor: palette.accent },
          ]}
        >
          <Text
            style={[
              styles.langText,
              {
                color:
                  lang === "en" ? palette.accentOnSolid : palette.textSecondary,
              },
            ]}
          >
            EN
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setLang("ar")}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityState={{ selected: lang === "ar" }}
          style={[
            styles.langOption,
            lang === "ar" && { backgroundColor: palette.accent },
          ]}
        >
          <Text
            style={[
              styles.langText,
              {
                color:
                  lang === "ar" ? palette.accentOnSolid : palette.textSecondary,
              },
            ]}
          >
            AR
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  themeButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    height: 32,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  themeGlyph: {
    fontSize: 13,
    fontWeight: "700",
  },
  themeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  langGroup: {
    flexDirection: "row",
    alignItems: "center",
    height: 32,
    padding: 2,
    borderRadius: 8,
    borderWidth: 1,
  },
  langOption: {
    height: 26,
    paddingHorizontal: 9,
    borderRadius: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  langText: {
    fontSize: 11,
    fontWeight: "700",
  },
});
