import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { HeaderControls } from "../components/HeaderControls";
import { usePreferences } from "../context/PreferencesContext";
import { bilingual, COPY } from "../lib/i18n";
import { supabase } from "../lib/supabase";

type AuthMode = "signin" | "signup";

export function AuthScreen() {
  const { palette, lang, isRTL } = usePreferences();

  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const rowDir = isRTL ? "row-reverse" : "row";
  const textAlign = isRTL ? "right" : "left";

  const headerTitle = bilingual(
    lang,
    mode === "signin"
      ? COPY.auth.welcomeBack.en
      : COPY.auth.createAccountTitle.en,
    mode === "signin"
      ? COPY.auth.welcomeBack.ar
      : COPY.auth.createAccountTitle.ar
  );
  const emailLabel = bilingual(
    lang,
    COPY.auth.emailLabel.en,
    COPY.auth.emailLabel.ar
  );
  const passwordLabel = bilingual(
    lang,
    COPY.auth.passwordLabel.en,
    COPY.auth.passwordLabel.ar
  );

  const handleSubmit = async () => {
    setErrorMessage(null);
    setInfoMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage(COPY.auth.missingFieldsError[lang]);
      return;
    }

    if (mode === "signup" && password.length < 6) {
      setErrorMessage(COPY.auth.shortPasswordError[lang]);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (error) {
          setErrorMessage(error.message);
        }
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
        });
        if (error) {
          setErrorMessage(error.message);
          return;
        }
        if (!data.session) {
          setInfoMessage(COPY.auth.signUpSuccessInfo[lang]);
          setMode("signin");
          setPassword("");
        }
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "An unexpected error occurred."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        {
          backgroundColor: palette.background,
          paddingTop:
            Platform.OS === "android" ? (StatusBar.currentHeight ?? 0) : 0,
        },
      ]}
    >
      {/* Top Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: palette.card,
            borderBottomColor: palette.border,
            flexDirection: rowDir,
          },
        ]}
      >
        <View style={[styles.brandRow, { flexDirection: rowDir }]}>
          <View style={[styles.brandIcon, { backgroundColor: palette.accent }]}>
            <Text style={styles.brandGlyph}>✓</Text>
          </View>
          <View style={styles.brandTextWrap}>
            <Text
              numberOfLines={1}
              style={[
                styles.brandName,
                { color: palette.textPrimary, textAlign },
              ]}
            >
              {COPY.brandShort[lang]}
            </Text>
            <Text
              numberOfLines={1}
              style={[
                styles.brandSub,
                { color: palette.textSecondary, textAlign },
              ]}
            >
              {COPY.brandSubtitle[lang]}
            </Text>
          </View>
        </View>
        <HeaderControls />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Hero Intro */}
          <View style={styles.hero}>
            <View
              style={[
                styles.authBadge,
                {
                  backgroundColor: palette.accentSoft,
                  borderColor: palette.accentSoftBorder,
                },
              ]}
            >
              <Text style={[styles.authBadgeText, { color: palette.accentText }]}>
                {COPY.auth.badge[lang]}
              </Text>
            </View>
            <Text style={[styles.heroTitle, { color: palette.textPrimary }]}>
              {COPY.brandShort[lang]}
            </Text>
            <Text style={[styles.heroSubtitle, { color: palette.textSecondary }]}>
              {COPY.brandTitle[lang]}
            </Text>
          </View>

          {/* Auth Card */}
          <View
            style={[
              styles.card,
              {
                backgroundColor: palette.card,
                borderColor: palette.border,
              },
            ]}
          >
            <View style={[styles.bilingualHeader, { flexDirection: rowDir }]}>
              <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
                {headerTitle.primary}
              </Text>
              <Text
                style={[styles.cardSecondary, { color: palette.textSecondary }]}
              >
                {headerTitle.secondary}
              </Text>
            </View>

            <Text
              style={[
                styles.cardDesc,
                { color: palette.textSecondary, textAlign },
              ]}
            >
              {mode === "signin"
                ? COPY.auth.signInDesc[lang]
                : COPY.auth.signUpDesc[lang]}
            </Text>

            {/* Sign In / Sign Up Segmented Switch */}
            <View
              style={[
                styles.modeTrack,
                {
                  backgroundColor: palette.background,
                  borderColor: palette.border,
                  flexDirection: rowDir,
                },
              ]}
            >
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  setMode("signin");
                  setErrorMessage(null);
                  setInfoMessage(null);
                }}
                style={[
                  styles.modeTab,
                  mode === "signin" && { backgroundColor: palette.accent },
                ]}
              >
                <Text
                  style={[
                    styles.modeTabText,
                    {
                      color:
                        mode === "signin"
                          ? palette.accentOnSolid
                          : palette.textSecondary,
                    },
                  ]}
                >
                  {COPY.auth.signInTab[lang]}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  setMode("signup");
                  setErrorMessage(null);
                  setInfoMessage(null);
                }}
                style={[
                  styles.modeTab,
                  mode === "signup" && { backgroundColor: palette.accent },
                ]}
              >
                <Text
                  style={[
                    styles.modeTabText,
                    {
                      color:
                        mode === "signup"
                          ? palette.accentOnSolid
                          : palette.textSecondary,
                    },
                  ]}
                >
                  {COPY.auth.signUpTab[lang]}
                </Text>
              </TouchableOpacity>
            </View>

            {errorMessage && (
              <View
                style={[
                  styles.alertBox,
                  {
                    backgroundColor: palette.dangerSoft,
                    borderColor: palette.dangerBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.alertText,
                    { color: palette.danger, textAlign },
                  ]}
                >
                  {errorMessage}
                </Text>
              </View>
            )}

            {infoMessage && (
              <View
                style={[
                  styles.alertBox,
                  {
                    backgroundColor: palette.infoBg,
                    borderColor: palette.infoBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.alertText,
                    { color: palette.infoText, textAlign },
                  ]}
                >
                  {infoMessage}
                </Text>
              </View>
            )}

            {/* Email Field */}
            <View style={styles.fieldGroup}>
              <View style={[styles.bilingualHeader, { flexDirection: rowDir }]}>
                <Text style={[styles.label, { color: palette.textPrimary }]}>
                  {emailLabel.primary}
                </Text>
                <Text style={[styles.labelSub, { color: palette.textMuted }]}>
                  {emailLabel.secondary}
                </Text>
              </View>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder={COPY.auth.emailPlaceholder[lang]}
                placeholderTextColor={palette.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                textContentType="emailAddress"
                editable={!submitting}
                style={[
                  styles.input,
                  {
                    backgroundColor: palette.inputBackground,
                    borderColor: palette.border,
                    color: palette.textPrimary,
                    textAlign,
                  },
                ]}
              />
            </View>

            {/* Password Field */}
            <View style={styles.fieldGroup}>
              <View style={[styles.bilingualHeader, { flexDirection: rowDir }]}>
                <Text style={[styles.label, { color: palette.textPrimary }]}>
                  {passwordLabel.primary}
                </Text>
                <Text style={[styles.labelSub, { color: palette.textMuted }]}>
                  {passwordLabel.secondary}
                </Text>
              </View>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder={
                  mode === "signin"
                    ? COPY.auth.passwordPlaceholderSignIn[lang]
                    : COPY.auth.passwordPlaceholderSignUp[lang]
                }
                placeholderTextColor={palette.textMuted}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                textContentType={
                  mode === "signin" ? "password" : "newPassword"
                }
                editable={!submitting}
                onSubmitEditing={handleSubmit}
                returnKeyType="done"
                style={[
                  styles.input,
                  {
                    backgroundColor: palette.inputBackground,
                    borderColor: palette.border,
                    color: palette.textPrimary,
                    textAlign,
                  },
                ]}
              />
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.8}
              style={[
                styles.submitButton,
                {
                  backgroundColor: palette.accent,
                  opacity: submitting ? 0.65 : 1,
                  flexDirection: rowDir,
                },
              ]}
            >
              {submitting ? (
                <ActivityIndicator color={palette.accentOnSolid} size="small" />
              ) : null}
              <Text
                style={[styles.submitText, { color: palette.accentOnSolid }]}
              >
                {submitting
                  ? mode === "signin"
                    ? COPY.auth.signingIn[lang]
                    : COPY.auth.creatingAccount[lang]
                  : mode === "signin"
                    ? COPY.auth.signInTab[lang]
                    : COPY.auth.createAccountBtn[lang]}
              </Text>
            </TouchableOpacity>

            {/* Mode Helper Footer */}
            <View style={[styles.footerPrompt, { flexDirection: rowDir }]}>
              <Text style={[styles.footerText, { color: palette.textSecondary }]}>
                {mode === "signin"
                  ? COPY.auth.noAccountPrompt[lang]
                  : COPY.auth.haveAccountPrompt[lang]}
              </Text>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => {
                  setMode(mode === "signin" ? "signup" : "signin");
                  setErrorMessage(null);
                  setInfoMessage(null);
                }}
              >
                <Text style={[styles.footerLink, { color: palette.accent }]}>
                  {mode === "signin"
                    ? COPY.auth.signUpTab[lang]
                    : COPY.auth.signInTab[lang]}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  header: {
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  brandRow: {
    flex: 1,
    alignItems: "center",
    gap: 10,
  },
  brandIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  brandGlyph: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },
  brandTextWrap: {
    flex: 1,
  },
  brandName: {
    fontSize: 15,
    fontWeight: "700",
  },
  brandSub: {
    fontSize: 11,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 18,
    paddingVertical: 24,
  },
  hero: {
    alignItems: "center",
    marginBottom: 20,
    gap: 6,
  },
  authBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  authBadgeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  heroSubtitle: {
    fontSize: 13,
    textAlign: "center",
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  bilingualHeader: {
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 8,
  },
  cardTitle: {
    fontSize: 19,
    fontWeight: "700",
  },
  cardSecondary: {
    fontSize: 13,
    fontWeight: "500",
  },
  cardDesc: {
    fontSize: 13,
    lineHeight: 19,
  },
  modeTrack: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  modeTab: {
    flex: 1,
    height: 36,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  modeTabText: {
    fontSize: 13,
    fontWeight: "600",
  },
  alertBox: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  alertText: {
    fontSize: 13,
    lineHeight: 18,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
  },
  labelSub: {
    fontSize: 11,
  },
  input: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 14,
  },
  submitButton: {
    height: 46,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
  },
  submitText: {
    fontSize: 15,
    fontWeight: "600",
  },
  footerPrompt: {
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
  },
  footerText: {
    fontSize: 12,
  },
  footerLink: {
    fontSize: 12,
    fontWeight: "700",
  },
});
