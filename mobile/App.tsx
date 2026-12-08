import "react-native-url-polyfill/auto";
import type { Session } from "@supabase/supabase-js";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { ErrorBoundary } from "./src/components/ErrorBoundary";
import {
  PreferencesProvider,
  usePreferences,
} from "./src/context/PreferencesContext";
import { COPY } from "./src/lib/i18n";
import { registerSupabaseAppStateRefresh, supabase } from "./src/lib/supabase";
import { AuthScreen } from "./src/screens/AuthScreen";
import { TasksScreen } from "./src/screens/TasksScreen";

function RootNavigator() {
  const { theme, palette, lang } = usePreferences();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    registerSupabaseAppStateRefresh();

    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data.session ?? null);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession ?? null);
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <StatusBar
        barStyle={theme === "dark" ? "light-content" : "dark-content"}
      />
      {loading ? (
        <SafeAreaView
          style={[styles.loadingWrap, { backgroundColor: palette.background }]}
        >
          <ActivityIndicator size="large" color={palette.accent} />
          <Text style={[styles.loadingText, { color: palette.textSecondary }]}>
            {COPY.dashboard.verifyingSession[lang]}
          </Text>
        </SafeAreaView>
      ) : session ? (
        <TasksScreen session={session} />
      ) : (
        <AuthScreen />
      )}
    </View>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PreferencesProvider>
        <RootNavigator />
      </PreferencesProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loadingWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: "500",
  },
});
