import { useThemeColors, useThemedStyles } from "@/state/ThemeProvider";
import { createCommonStyles, type ThemeColors } from "@/theme";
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
  type ViewStyle,
} from "react-native";
import {
  createCSSAnimatedComponent,
  useReducedMotion,
} from "react-native-reanimated";
import { EASE_OUT_CSS, PRESS_DURATION, STATE_DURATION } from "./motion";

const ButtonSurface = createCSSAnimatedComponent(View);

export function ProductImage({
  uri,
  style,
  iconSize = 20,
}: {
  uri?: string;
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
      source={{ uri }}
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
  scale = 0.98,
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
            transitionProperty: ["transform", "opacity"],
            transitionDuration: PRESS_DURATION,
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
  size = 36,
  iconSize = 20,
  disabled = false,
  style,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  tone?: "neutral" | "accent" | "accentSoft" | "danger";
  size?: number;
  iconSize?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const iconColor =
    tone === "accent" || tone === "accentSoft"
      ? colors.accent
      : tone === "danger"
        ? colors.danger
        : colors.dark;
  const backgroundColor =
    tone === "accentSoft"
      ? colors.accentSoft
      : tone === "danger"
        ? colors.dangerSoft
        : colors.fill;
  return (
    <PressableScale
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      scale={0.92}
      hitSlop={6}
      style={[
        s.iconBtn,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor,
        },
        style,
      ]}
    >
      <Icon name={icon} size={iconSize} color={iconColor} />
    </PressableScale>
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

export function StatusPill({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "accent" | "green";
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  return (
    <View
      style={[
        s.pill,
        tone === "accent" && s.pillAccent,
        tone === "green" && s.pillGreen,
      ]}
    >
      <View
        style={[
          s.pillDot,
          tone === "accent" && { backgroundColor: colors.accent },
          tone === "green" && { backgroundColor: colors.green },
        ]}
      />
      <Text
        style={[
          s.pillText,
          tone === "accent" && { color: colors.accent },
          tone === "green" && { color: colors.green },
        ]}
      >
        {label}
      </Text>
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
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      scale={0.96}
      hitSlop={6}
      style={[s.chip, selected && s.chipSelected]}
    >
      {icon && (
        <Icon
          name={icon}
          size={14}
          color={selected ? "#fff" : colors.secondary}
        />
      )}
      <Text style={[s.chipText, selected && s.chipTextSelected]}>{label}</Text>
    </PressableScale>
  );
}

export function Btn({
  label,
  onPress,
  icon,
  secondary = false,
  small = false,
  disabled = false,
  tone = "dark",
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  secondary?: boolean;
  small?: boolean;
  disabled?: boolean;
  tone?: "dark" | "accent";
}) {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const [pressed, setPressed] = useState(false);
  const reduced = useReducedMotion();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      hitSlop={6}
      pressRetentionOffset={16}
    >
      <ButtonSurface
        style={[
          s.button,
          tone === "accent" && !secondary && s.accentButton,
          secondary && s.secondary,
          small && s.smallButton,
          {
            transform: [{ scale: pressed && !reduced ? 0.98 : 1 }],
            opacity: disabled ? 0.45 : pressed ? 0.88 : 1,
            transitionProperty: ["transform", "opacity"],
            transitionDuration: PRESS_DURATION,
            transitionTimingFunction: EASE_OUT_CSS,
          },
        ]}
      >
        {icon && (
          <Icon
            name={icon}
            size={small ? 16 : 18}
            color={secondary ? colors.accent : "#fff"}
          />
        )}
        <Text
          style={[
            s.buttonText,
            small && s.smallButtonText,
            secondary && { color: colors.accent },
          ]}
        >
          {label}
        </Text>
      </ButtonSurface>
    </Pressable>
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
  helper,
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
  helper?: string;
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
      <View
        style={[
          s.fieldControl,
          focused && s.fieldFocused,
          !!error && s.fieldError,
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
      </View>
      {error ? (
        <FieldError message={error} />
      ) : helper ? (
        <Text style={s.smallLabel}>{helper}</Text>
      ) : null}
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
    smallButton: {
      minHeight: 42,
      paddingVertical: 10,
      paddingHorizontal: 14,
      borderRadius: 21,
    },
    smallButtonText: { fontSize: 14 },
    button: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      backgroundColor: C.accentSolid,
      minHeight: 52,
      borderRadius: 26,
      paddingVertical: 14,
      paddingHorizontal: 18,
    },
    accentButton: { backgroundColor: C.accentSolid },
    secondary: { backgroundColor: C.fill },
    buttonText: {
      color: "#fff",
      fontSize: 17,
      fontWeight: "600",
      letterSpacing: -0.4,
    },
    fieldControl: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      borderWidth: 1.5,
      borderColor: C.border,
      borderRadius: 12,
      paddingHorizontal: 14,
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
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 12,
      minHeight: 36,
      borderRadius: 999,
      backgroundColor: C.fill,
      justifyContent: "center",
    },
    chipSelected: { backgroundColor: C.accentSolid },
    chipPressed: { opacity: 0.72 },
    chipText: {
      fontSize: 13,
      fontWeight: "600",
      color: C.dark,
      fontVariant: ["tabular-nums"],
    },
    chipTextSelected: { color: "#fff" },
    pill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: 999,
      backgroundColor: C.wash,
      alignSelf: "flex-start",
    },
    pillAccent: { backgroundColor: C.accentSoft },
    pillGreen: { backgroundColor: C.greenSoft },
    pillDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: C.secondary,
    },
    pillText: { fontSize: 11, fontWeight: "600", color: C.secondary },
    iconBtn: {
      alignItems: "center",
      justifyContent: "center",
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: C.border,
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
