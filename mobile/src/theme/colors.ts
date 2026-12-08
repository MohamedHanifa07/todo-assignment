export type ThemeMode = "dark" | "light";

export interface ThemePalette {
  mode: ThemeMode;
  background: string;
  card: string;
  surfaceMuted: string;
  inputBackground: string;
  border: string;
  divider: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentPressed: string;
  accentSoft: string;
  accentSoftBorder: string;
  accentText: string;
  accentOnSolid: string;
  blueAccent: string;
  danger: string;
  dangerSoft: string;
  dangerBorder: string;
  infoBg: string;
  infoBorder: string;
  infoText: string;
}

export const DARK_PALETTE: ThemePalette = {
  mode: "dark",
  background: "#0B0F17",
  card: "#111827",
  surfaceMuted: "#1E293B",
  inputBackground: "#0B0F17",
  border: "#1E293B",
  divider: "#1E293B",
  textPrimary: "#F8FAFC",
  textSecondary: "#94A3B8",
  textMuted: "#64748B",
  accent: "#6366F1",
  accentPressed: "#5558E6",
  accentSoft: "rgba(99, 102, 241, 0.18)",
  accentSoftBorder: "rgba(99, 102, 241, 0.38)",
  accentText: "#A5B4FC",
  accentOnSolid: "#FFFFFF",
  blueAccent: "#3B82F6",
  danger: "#F87171",
  dangerSoft: "rgba(127, 29, 29, 0.35)",
  dangerBorder: "rgba(239, 68, 68, 0.38)",
  infoBg: "rgba(30, 58, 138, 0.35)",
  infoBorder: "rgba(59, 130, 246, 0.4)",
  infoText: "#BFDBFE",
};

export const LIGHT_PALETTE: ThemePalette = {
  mode: "light",
  background: "#F8FAFC",
  card: "#FFFFFF",
  surfaceMuted: "#F1F5F9",
  inputBackground: "#FFFFFF",
  border: "#E2E8F0",
  divider: "#E2E8F0",
  textPrimary: "#0F172A",
  textSecondary: "#475569",
  textMuted: "#94A3B8",
  accent: "#6366F1",
  accentPressed: "#4F46E5",
  accentSoft: "rgba(99, 102, 241, 0.10)",
  accentSoftBorder: "rgba(99, 102, 241, 0.25)",
  accentText: "#4F46E5",
  accentOnSolid: "#FFFFFF",
  blueAccent: "#3B82F6",
  danger: "#DC2626",
  dangerSoft: "#FEF2F2",
  dangerBorder: "#FECACA",
  infoBg: "#EFF6FF",
  infoBorder: "#BFDBFE",
  infoText: "#1E40AF",
};
