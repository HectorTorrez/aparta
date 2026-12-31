import { useThemeColors, useThemedStyles } from "@/state/ThemeProvider";
import { createCommonStyles, FONTS, type ThemeColors } from "@/theme";
import { splitMoneyParts } from "@/utils/format";
import { thumbnailUrl } from "@/utils/images";
import { sanitizeDecimalInput } from "@/utils/numbers";
import Ionicons from "@expo/vector-icons/Ionicons";
import React, { useState } from "react";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type AccessibilityRole,
  type AccessibilityState,
  type ImageStyle,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import {
  createCSSAnimatedComponent,
  useReducedMotion,
} from "react-native-reanimated";
import {
  Button as ArcButton,
  IconButton as ArcIconButton,
  type ButtonSize,
} from "./arc/button";
import { Chip as ArcChip } from "./arc/chip";
import { EASE_OUT_CSS, PRESS_DURATION, STATE_DURATION } from "./motion";

const ButtonSurface = createCSSAnimatedComponent(View);

export function MoneyAmount({
  value,
  size,
  color = "#fff",
  fractionOpacity = 0.68,
  style,
  numberOfLines = 1,
}: {
  value: number;
  size: number;
  color?: string;
  fractionOpacity?: number;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  const { whole, fraction } = splitMoneyParts(value);
  const fractionSize = Math.max(14, Math.round(size * 0.68));
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        {
          fontSize: size,
          fontFamily: FONTS.bold,
          fontWeight: "700",
          letterSpacing: -Math.max(0.6, size * 0.038),
          color,
          fontVariant: ["tabular-nums"],
        },
        style,
      ]}
    >
      {whole}
      {fraction ? (
        <Text
          style={{
            fontSize: fractionSize,
            fontFamily: FONTS.semibold,
            fontWeight: "600",
            letterSpacing: -0.4,
            opacity: fractionOpacity,
          }}
        >
          {fraction}
        </Text>
      ) : null}
    </Text>
  );
}

export function ProductImage({
  uri,
  style,
  iconSize = 20,
  original = false,
}: {
  uri?: string;
  original?: boolean;
  style: StyleProp<ImageStyle>;
  iconSize?: number;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const [failedUri, setFailedUri] = useState<string | null>(null);
  if (!uri || failedUri === uri)
    return (
      <View
        style={[style as StyleProp<ViewStyle>, s.imageFallback]}
        accessibilityLabel="Producto sin foto"
      >
        <Icon name="pricetag-outline" size={iconSize} color={colors.muted} />
      </View>
    );
  return (
    <Image
      source={{ uri: original ? uri : thumbnailUrl(uri, 320) }}
      style={style}
      onError={() => setFailedUri(uri)}
    />
  );
}

export function ProgressFill({
  ratio,
  color,
}: {
  ratio: number;
  color: string;
}) {
  const s = useThemedStyles(createStyles);
  const reduced = useReducedMotion();
  const clamped = Math.min(1, Math.max(0, ratio));
  return (
    <ButtonSurface
      style={[
        s.progressFill,
        {
          width: `${clamped * 100}%`,
          backgroundColor: color,
          transitionProperty: ["width", "backgroundColor"],
          transitionDuration: reduced ? "0ms" : STATE_DURATION,
          transitionTimingFunction: EASE_OUT_CSS,
        },
      ]}
    />
  );
}

export function PressableScale({
  children,
  onPress,
  style,
  containerStyle,
  scale = 0.97,
  disabled = false,
  hitSlop = 4,
  accessibilityRole = "button",
  accessibilityLabel,
  accessibilityState,
}: {
  children: React.ReactNode;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  scale?: number;
  disabled?: boolean;
  hitSlop?: number;
  accessibilityRole?: AccessibilityRole;
  accessibilityLabel?: string;
  accessibilityState?: AccessibilityState;
}) {
  const [pressed, setPressed] = useState(false);
  const reduced = useReducedMotion();
  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled, ...accessibilityState }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      hitSlop={hitSlop}
      pressRetentionOffset={16}
      style={containerStyle}
    >
      <ButtonSurface
        style={[
          style,
          {
            transform: [{ scale: pressed && !reduced ? scale : 1 }],
            opacity: disabled ? 0.45 : pressed ? 0.9 : 1,
            transitionProperty: [
              "transform",
              "opacity",
              "backgroundColor",
              "borderColor",
            ],
            transitionDuration: reduced ? "0ms" : PRESS_DURATION,
            transitionTimingFunction: EASE_OUT_CSS,
          },
        ]}
      >
        {children}
      </ButtonSurface>
    </Pressable>
  );
}

export type IconName = React.ComponentProps<typeof Ionicons>["name"];

export const Icon = ({
  name,
  size = 20,
  color,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) => {
  const colors = useThemeColors();
  return <Ionicons name={name} size={size} color={color ?? colors.muted} />;
};

export function IconButton({
  icon,
  label,
  onPress,
  tone = "neutral",
  plain = false,
  size = "sm",
  disabled = false,
  style,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  tone?: "neutral" | "danger";
  plain?: boolean;
  size?: ButtonSize;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <ArcIconButton
      icon={icon}
      accessibilityLabel={label}
      variant={plain ? "ghost" : "tinted"}
      tone={tone === "danger" ? "danger" : "accent"}
      size={size}
      disabled={disabled}
      onPress={onPress}
      style={style}
    />
  );
}

export function RequiredMark() {
  const s = useThemedStyles(createStyles);
  return <Text style={s.requiredMark}> *</Text>;
}

export function FieldError({ message }: { message?: string }) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  if (!message) return null;
  return (
    <View style={s.errorRow} accessibilityRole="alert">
      <Icon name="alert-circle" size={15} color={colors.danger} />
      <Text style={s.errorText}>{message}</Text>
    </View>
  );
}

export function Chip({
  label,
  selected = false,
  onPress,
  icon,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  icon?: IconName;
}) {
  return (
    <ArcChip
      label={label}
      icon={icon}
      variant="outline"
      size="sm"
      selected={selected}
      onPress={onPress}
    />
  );
}

export function Btn({
  label,
  onPress,
  icon,
  secondary = false,
  small = false,
  disabled = false,
  loading = false,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  secondary?: boolean;
  small?: boolean;
  disabled?: boolean;
  loading?: boolean;
}) {
  return (
    <ArcButton
      fullWidth
      label={label}
      icon={icon}
      variant={secondary ? "secondary" : "primary"}
      size={small ? "md" : "lg"}
      state={loading ? "loading" : "idle"}
      disabled={disabled && !loading}
      onPress={onPress}
    />
  );
}

export function Field({
  label,
  value,
  set,
  placeholder,
  numeric = false,
  prefix,
  error,
  optional = false,
  required = false,
  onBlur,
  autoCapitalize,
  autoComplete,
  autoCorrect,
  keyboardType,
  textContentType,
  returnKeyType,
  onSubmitEditing,
  inputRef,
  maxLength,
}: {
  label: string;
  value: string;
  set: (v: string) => void;
  placeholder?: string;
  numeric?: boolean;
  prefix?: string;
  error?: string;
  optional?: boolean;
  required?: boolean;
  onBlur?: () => void;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  autoComplete?: TextInputProps["autoComplete"];
  autoCorrect?: boolean;
  keyboardType?: TextInputProps["keyboardType"];
  textContentType?: TextInputProps["textContentType"];
  returnKeyType?: TextInputProps["returnKeyType"];
  onSubmitEditing?: () => void;
  inputRef?: React.Ref<React.ComponentRef<typeof TextInput>>;
  maxLength?: number;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const reduced = useReducedMotion();
  const [focused, setFocused] = useState(false);
  const handleChange = (text: string) => {
    set(numeric ? sanitizeDecimalInput(text) : text);
  };
  return (
    <View style={s.fieldGroup}>
      <View style={s.labelRow}>
        <Text style={s.fieldLabel}>
          {label}
          {required && !optional ? <RequiredMark /> : null}
        </Text>
        {optional && <Text style={s.optionalTag}>Opcional</Text>}
      </View>
      <ButtonSurface
        style={[
          s.fieldControl,
          focused && s.fieldFocused,
          !!error && s.fieldError,
          {
            transitionProperty: ["borderColor", "backgroundColor"],
            transitionDuration: reduced ? "0ms" : "150ms",
            transitionTimingFunction: EASE_OUT_CSS,
          },
        ]}
      >
        {prefix && <Text style={s.prefix}>{prefix}</Text>}
        <TextInput
          ref={inputRef}
          style={s.fieldInput}
          accessibilityLabel={label}
          value={value}
          onChangeText={handleChange}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          keyboardType={keyboardType ?? (numeric ? "decimal-pad" : "default")}
          autoCapitalize={autoCapitalize ?? (numeric ? "none" : "sentences")}
          autoComplete={autoComplete}
          autoCorrect={autoCorrect}
          textContentType={textContentType}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          maxLength={maxLength}
        />
        <View style={s.clearSlot}>
          {value.length > 0 && focused && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Limpiar ${label}`}
              hitSlop={10}
              onPress={() => set("")}
              style={s.clearButton}
            >
              <Icon name="close-circle" size={18} color={colors.muted} />
            </Pressable>
          )}
        </View>
      </ButtonSurface>
      <FieldError message={error} />
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    ...createCommonStyles(C),
    fieldGroup: { gap: 7 },
    labelRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
    },
    optionalTag: { fontSize: 12, color: C.muted, fontWeight: "500" },
    requiredMark: { color: C.danger, fontWeight: "700" },
    fieldControl: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      borderWidth: 1.5,
      borderColor: C.border,
      borderRadius: 16,
      paddingHorizontal: 16,
      minHeight: 52,
      backgroundColor: C.surface,
    },
    fieldFocused: { borderColor: C.accent, backgroundColor: C.surface },
    fieldError: { borderColor: C.danger, backgroundColor: C.dangerSoft },
    prefix: {
      fontSize: 17,
      fontWeight: "600",
      color: C.secondary,
    },
    fieldInput: {
      flex: 1,
      fontSize: 16,
      color: C.dark,
      paddingVertical: 13,
      minWidth: 0,
      outlineWidth: 0,
    },
    clearSlot: {
      width: 26,
      alignItems: "center",
      justifyContent: "center",
    },
    clearButton: { padding: 4 },
    errorRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    errorText: {
      flex: 1,
      color: C.danger,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: "500",
    },
    imageFallback: {
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: C.wash,
    },
    progressFill: {
      position: "absolute",
      top: 0,
      bottom: 0,
      left: 0,
      borderRadius: 999,
    },
  });
