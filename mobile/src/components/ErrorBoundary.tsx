import React from "react";
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  componentStack: string | null;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      componentStack: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    this.setState({
      error,
      componentStack: info.componentStack ?? null,
    });
  }

  private handleReset = (): void => {
    this.setState({
      hasError: false,
      error: null,
      componentStack: null,
    });
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const message =
      this.state.error?.message || "An unexpected runtime error occurred.";

    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.card}>
            <Text style={styles.badge}>Runtime Error</Text>
            <Text style={styles.title}>Something went wrong</Text>
            <Text style={styles.subtitle}>
              Taskflow caught an error to prevent Expo Go from closing.
            </Text>

            <View style={styles.errorBox}>
              <Text style={styles.errorName}>
                {this.state.error?.name ?? "Error"}
              </Text>
              <Text style={styles.errorMessage}>{message}</Text>
              {this.state.componentStack ? (
                <Text style={styles.stackText} numberOfLines={10}>
                  {this.state.componentStack.trim()}
                </Text>
              ) : null}
            </View>

            <Pressable onPress={this.handleReset} style={styles.retryButton}>
              <Text style={styles.retryText}>Try Again</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#0B0F17",
  },
  container: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: "#111827",
    borderColor: "#1E293B",
    borderWidth: 1,
    borderRadius: 14,
    padding: 20,
    gap: 12,
  },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(239, 68, 68, 0.16)",
    color: "#F87171",
    fontSize: 12,
    fontWeight: "700",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: "hidden",
  },
  title: {
    color: "#F8FAFC",
    fontSize: 20,
    fontWeight: "700",
  },
  subtitle: {
    color: "#94A3B8",
    fontSize: 13,
    lineHeight: 19,
  },
  errorBox: {
    backgroundColor: "#0B0F17",
    borderColor: "#1E293B",
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    gap: 6,
  },
  errorName: {
    color: "#F87171",
    fontSize: 13,
    fontWeight: "700",
  },
  errorMessage: {
    color: "#E2E8F0",
    fontSize: 13,
    lineHeight: 18,
  },
  stackText: {
    color: "#64748B",
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
  retryButton: {
    backgroundColor: "#6366F1",
    borderRadius: 10,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  retryText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
});
