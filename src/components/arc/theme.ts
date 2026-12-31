import { useColorSchemeMode, useThemeColors } from "../../state/ThemeProvider";
import { FONTS, type ThemeColors as AppColors } from "../../theme";

export * as motion from "./motion";

const buildColors = (app: AppColors) => ({
  background: app.surface,
  surface: app.surface,
  surfaceRaised: app.surface,
  surfaceMuted: app.wash,
  canvas: app.bg,
  foreground: app.dark,
  textSecondary: app.secondary,
  textMuted: app.muted,
  border: app.border,
  borderSubtle: app.borderSubtle,
  borderStrong: app.tertiary,
  controlTrack: app.border,
  controlThumb: "#ffffff",
  shadow: "#000000",
  accent: app.accentSolid,
  accentForeground: app.accentInk,
  accentSoft: app.accentSoft,
  controlOn: app.accentSolid,
  controlGlyph: app.accentInk,
  success: app.green,
  warning: app.warning,
  danger: app.danger,
  info: app.accentSolid,
});

export type ThemeColors = ReturnType<typeof buildColors>;

const colorCache = new WeakMap<AppColors, ThemeColors>();

function arcColors(app: AppColors): ThemeColors {
  const cached = colorCache.get(app);
  if (cached) return cached;
  const colors = buildColors(app);
  colorCache.set(app, colors);
  return colors;
}

export function useTheme() {
  return { colors: arcColors(useThemeColors()), scheme: useColorSchemeMode() };
}

export const radius = {
  xs: 8,
  sm: 12,
  control: 16,
  panel: 24,
  surface: 28,
  sheet: 32,
  pill: 999,
} as const;

export const controlHeight = { sm: 36, md: 44, lg: 52 } as const;

export const fonts = {
  body: FONTS.regular,
  bodyMedium: FONTS.medium,
} as const;

export const type = {
  display: { fontFamily: fonts.bodyMedium, fontSize: 28, lineHeight: 32, letterSpacing: -0.7 },
  title: { fontFamily: fonts.bodyMedium, fontSize: 22, lineHeight: 26, letterSpacing: -0.5 },
  headline: { fontFamily: fonts.bodyMedium, fontSize: 17, lineHeight: 24, letterSpacing: -0.17 },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, letterSpacing: -0.15 },
  bodyMedium: { fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 21, letterSpacing: -0.15 },
  callout: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, letterSpacing: -0.14 },
  label: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, letterSpacing: -0.13 },
  caption: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16, letterSpacing: -0.06 },
} as const;

export type TypeVariant = keyof typeof type;

export const maxFontScale: Record<TypeVariant, number> = {
  display: 1.3,
  title: 1.4,
  headline: 1.6,
  body: 1.8,
  bodyMedium: 1.8,
  callout: 1.8,
  label: 1.6,
  caption: 1.6,
};
