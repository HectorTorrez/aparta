import { Platform, StyleSheet } from "react-native";

export interface ThemeColors {
  accent: string;
  accentSolid: string;
  accentSoft: string;
  dark: string;
  darkSoft: string;
  muted: string;
  secondary: string;
  tertiary: string;
  border: string;
  borderSubtle: string;
  bg: string;
  green: string;
  greenSoft: string;
  danger: string;
  dangerSoft: string;
  surface: string;
  wash: string;
  fill: string;
  glass: string;
  glassBorder: string;
  glassActive: string;
  tabInactive: string;
  warning: string;
  delivered: string;
  handle: string;
  toastBg: string;
  toastText: string;
  appleBg: string;
  appleText: string;
}

export const LIGHT_COLORS: ThemeColors = {
  accent: "#0A7C6E",
  accentSolid: "#0A7C6E",
  accentSoft: "#E3F1EF",
  dark: "#000000",
  darkSoft: "#1C1C1E",
  muted: "#8E8E93",
  secondary: "#6C6C70",
  tertiary: "#C4C4C7",
  border: "#E5E5EA",
  borderSubtle: "#EFEFF4",
  bg: "#F2F2F7",
  green: "#0A7C6E",
  greenSoft: "#E3F1EF",
  danger: "#D70015",
  dangerSoft: "#FDE8EA",
  surface: "#FFFFFF",
  wash: "#F2F2F7",
  fill: "rgba(118, 118, 128, 0.12)",
  glass: "rgba(249, 249, 249, 0.78)",
  glassBorder: "rgba(255, 255, 255, 0.9)",
  glassActive: "rgba(0, 0, 0, 0.05)",
  tabInactive: "#3C3C43",
  warning: "#D97706",
  delivered: "#3A3A3C",
  handle: "#C7C7CC",
  toastBg: "#1C1C1E",
  toastText: "#FFFFFF",
  appleBg: "#000000",
  appleText: "#FFFFFF",
};

export const DARK_COLORS: ThemeColors = {
  accent: "#38BDF8",
  accentSolid: "#0369A1",
  accentSoft: "#122D40",
  dark: "#F8FAFC",
  darkSoft: "#E2E8F0",
  muted: "#64748B",
  secondary: "#94A3B8",
  tertiary: "#475569",
  border: "#22303D",
  borderSubtle: "#1B2631",
  bg: "#0A0F14",
  green: "#38BDF8",
  greenSoft: "#122D40",
  danger: "#FB7185",
  dangerSoft: "#331822",
  surface: "#111820",
  wash: "#1B2631",
  fill: "#1D2A36",
  glass: "#17212B",
  glassBorder: "#263544",
  glassActive: "#233342",
  tabInactive: "#8BA0B5",
  warning: "#FBBF24",
  delivered: "#94A3B8",
  handle: "#334155",
  toastBg: "#1D2A36",
  toastText: "#F8FAFC",
  appleBg: "#FFFFFF",
  appleText: "#0A0F14",
};

export const C = LIGHT_COLORS;

export const TAB_BAR_CLEARANCE = Platform.OS === "web" ? 112 : 32;

export const WALLET_COLORS = [
  "#2F4858",
  "#8E3B2F",
  "#4E5D3A",
  "#5B4A6B",
  "#7A5C2E",
] as const;

export const type = {
  largeTitle: { fontSize: 34, fontWeight: "700", letterSpacing: -0.9 },
  title: { fontSize: 22, fontWeight: "700", letterSpacing: -0.6 },
  headline: { fontSize: 17, fontWeight: "600", letterSpacing: -0.4 },
  body: { fontSize: 17, letterSpacing: -0.4 },
  subhead: { fontSize: 15, letterSpacing: -0.2 },
  footnote: { fontSize: 13 },
  caption: { fontSize: 12 },
} as const;

export const cardElevation = {
  boxShadow: "0 1px 2px rgba(0, 0, 0, 0.04), 0 6px 16px rgba(0, 0, 0, 0.05)",
} as const;

export const createCommonStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    fieldLabel: { color: colors.dark, fontSize: 14, fontWeight: "600" },
    smallLabel: { fontSize: 12, color: colors.secondary, lineHeight: 18 },
    sectionHeading: {
      color: colors.dark,
      fontSize: 17,
      fontWeight: "600",
      letterSpacing: -0.2,
    },
    body: { color: colors.secondary, fontSize: 15, lineHeight: 22 },
    itemTitle: { fontSize: 16, color: colors.dark, fontWeight: "500" },
    logo: {
      color: colors.dark,
      fontSize: 32,
      letterSpacing: -1.9,
      fontWeight: "700",
    },
    eyebrow: {
      fontSize: 11,
      letterSpacing: 1.2,
      fontWeight: "600",
      color: colors.secondary,
      textTransform: "uppercase",
    },
    detailProduct: {
      flexDirection: "row",
      alignItems: "center",
      gap: 16,
      paddingBottom: 10,
    },
    detailImage: {
      width: 68,
      height: 68,
      borderRadius: 12,
      backgroundColor: colors.wash,
    },
    progress: {
      height: 8,
      borderRadius: 999,
      backgroundColor: colors.border,
      overflow: "hidden",
    },
    progressFill: {
      height: "100%",
      backgroundColor: colors.green,
      borderRadius: 999,
    },
    footerText: { color: colors.tertiary, fontSize: 8 },
    row: { flexDirection: "row", alignItems: "center", gap: 8 },
    between: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    statusDot: { width: 6, height: 6, borderRadius: 3 },
    listPanel: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      overflow: "hidden",
    },
    panelHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingHorizontal: 20,
      paddingTop: 18,
      paddingBottom: 14,
    },
    iconButton: {
      minWidth: 44,
      minHeight: 44,
      padding: 5,
      alignItems: "center",
      justifyContent: "center",
    },
    search: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 14,
      height: 48,
      backgroundColor: colors.surface,
    },
    searchInput: {
      flex: 1,
      fontSize: 16,
      color: colors.dark,
      minWidth: 80,
      paddingVertical: 6,
      outlineWidth: 0,
    },
    avatar: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: "center",
      justifyContent: "center",
    },
    miniProgress: {
      height: 4,
      borderRadius: 999,
      backgroundColor: colors.wash,
      overflow: "hidden",
      marginTop: 6,
    },
    miniFill: { height: "100%", borderRadius: 999, backgroundColor: colors.green },
    error: {
      color: colors.danger,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: "500",
    },
  });

export const commonStyles = createCommonStyles(LIGHT_COLORS);
