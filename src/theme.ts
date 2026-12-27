import { StyleSheet } from "react-native";

export const FONTS = {
  regular: "PlusJakartaSans_400Regular",
  medium: "PlusJakartaSans_500Medium",
  semibold: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
  extrabold: "PlusJakartaSans_800ExtraBold",
} as const;

export interface ThemeColors {
  accent: string;
  accentSolid: string;
  accentInk: string;
  accentSoft: string;
  gold: string;
  goldSoft: string;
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
  glassActive: string;
  tabInactive: string;
  warning: string;
  delivered: string;
  handle: string;
  toastBg: string;
  toastText: string;
  appleBg: string;
  appleText: string;
  avatars: readonly string[];
  cardDelivered: string;
}

export const LIGHT_COLORS: ThemeColors = {
  accent: "#17171A",
  accentSolid: "#17171A",
  accentInk: "#FFFFFF",
  accentSoft: "#EDEDF0",
  gold: "#A16207",
  goldSoft: "#FEF3C7",
  dark: "#17171A",
  darkSoft: "#2B2B31",
  muted: "#6E6E78",
  secondary: "#5B5B64",
  tertiary: "#C4C4CC",
  border: "#E1E1E6",
  borderSubtle: "#ECECF0",
  bg: "#F5F5F7",
  green: "#0B7A4B",
  greenSoft: "#E6F5EC",
  danger: "#C81E3A",
  dangerSoft: "#FFF1F2",
  surface: "#FFFFFF",
  wash: "#E9E9ED",
  fill: "rgba(23, 23, 26, 0.055)",
  glass: "rgba(255, 255, 255, 0.88)",
  glassActive: "rgba(23, 23, 26, 0.08)",
  tabInactive: "#6E6E78",
  warning: "#D97706",
  delivered: "#5B5B64",
  handle: "#C4C4CC",
  toastBg: "#1F1F23",
  toastText: "#F5F5F7",
  appleBg: "#17171A",
  appleText: "#FFFFFF",
  avatars: [
    "#17171A",
    "#2B2B31",
    "#404048",
    "#55555F",
    "#212126",
    "#35353C",
  ],
  cardDelivered: "#73737D",
};

export const DARK_COLORS: ThemeColors = {
  accent: "#F4F4F6",
  accentSolid: "#F4F4F6",
  accentInk: "#17171A",
  accentSoft: "rgba(255, 255, 255, 0.11)",
  gold: "#F2C96B",
  goldSoft: "rgba(242, 201, 107, 0.16)",
  dark: "#F4F4F6",
  darkSoft: "#DCDCE1",
  muted: "#8E8E98",
  secondary: "#A9A9B2",
  tertiary: "#55555E",
  border: "#33333A",
  borderSubtle: "#26262B",
  bg: "#0B0B0D",
  green: "#4ADE94",
  greenSoft: "rgba(74, 222, 148, 0.15)",
  danger: "#FB7185",
  dangerSoft: "rgba(251, 113, 133, 0.16)",
  surface: "#19191C",
  wash: "#27272C",
  fill: "rgba(244, 244, 246, 0.08)",
  glass: "rgba(25, 25, 28, 0.88)",
  glassActive: "rgba(255, 255, 255, 0.12)",
  tabInactive: "#8E8E98",
  warning: "#FBBF24",
  delivered: "#9A9AA4",
  handle: "#4A4A52",
  toastBg: "#2A2A2F",
  toastText: "#F4F4F6",
  appleBg: "#F4F4F6",
  appleText: "#17171A",
  avatars: [
    "#2E2E34",
    "#3D3D45",
    "#4C4C55",
    "#5B5B65",
    "#35353C",
    "#45454D",
  ],
  cardDelivered: "#6E6E78",
};

export const C = LIGHT_COLORS;

export const TAB_BAR_CLEARANCE = 32;

export const RESERVATION_CARDS = [
  "#2B4C9B",
  "#8E3B5E",
  "#1F6B52",
  "#5B4391",
  "#8A4B2A",
  "#1F6480",
] as const;

export const PHOTO_SCRIM = "rgba(0, 0, 0, 0.55)";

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
    sectionHeading: {
      color: colors.dark,
      fontSize: 17,
      fontWeight: "600",
      letterSpacing: -0.2,
    },
    body: { color: colors.secondary, fontSize: 15, lineHeight: 22 },
  });

export const commonStyles = createCommonStyles(LIGHT_COLORS);
