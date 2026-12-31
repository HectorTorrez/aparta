import Ionicons from "@expo/vector-icons/Ionicons";
import type { ComponentProps } from "react";
import { Text as RNText, type TextProps } from "react-native";
import { maxFontScale, type as typeScale, useTheme, type TypeVariant } from "./theme";

export type IconName = ComponentProps<typeof Ionicons>["name"];

const filledName = (icon: IconName) => icon.replace(/-outline$/, "") as IconName;

export function Icon({
  icon,
  size = 20,
  color,
  weight = "regular",
}: {
  icon: IconName;
  size?: number;
  color?: string;
  weight?: "regular" | "fill";
}) {
  const { colors } = useTheme();
  return (
    <Ionicons
      name={weight === "fill" ? filledName(icon) : icon}
      size={size}
      color={color ?? colors.foreground}
    />
  );
}

export type TextTone = "primary" | "secondary" | "muted" | "danger";

export function Text({
  variant = "body",
  tone = "primary",
  tabular,
  align,
  maxFontSizeMultiplier = maxFontScale[variant],
  style,
  ...rest
}: TextProps & {
  variant?: TypeVariant;
  tone?: TextTone;
  tabular?: boolean;
  align?: "left" | "center" | "right";
}) {
  const { colors } = useTheme();
  const color = {
    primary: colors.foreground,
    secondary: colors.textSecondary,
    muted: colors.textMuted,
    danger: colors.danger,
  }[tone];
  return (
    <RNText
      {...rest}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[
        typeScale[variant],
        { color },
        tabular && { fontVariant: ["tabular-nums"] },
        align && { textAlign: align },
        style,
      ]}
    />
  );
}
