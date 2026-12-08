import { useState, type ComponentRef, type Ref } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { passwordStrength } from "../../domain/auth";
import {
  useCommonStyles,
  useThemeColors,
  useThemedStyles,
} from "../../state/ThemeProvider";
import type { ThemeColors } from "../../theme";
import { FieldError, Icon, RequiredMark } from "../ui";

export function PasswordField({
  label,
  value,
  onChange,
  placeholder,
  error,
  required = false,
  onBlur,
  showStrength = false,
  autoComplete = "current-password",
  textContentType,
  returnKeyType,
  onSubmitEditing,
  inputRef,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  required?: boolean;
  onBlur?: () => void;
  showStrength?: boolean;
  autoComplete?: "current-password" | "new-password";
  textContentType?: TextInputProps["textContentType"];
  returnKeyType?: TextInputProps["returnKeyType"];
  onSubmitEditing?: () => void;
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
  maxLength?: number;
}) {
  const colors = useThemeColors();
  const commonStyles = useCommonStyles();
  const s = useThemedStyles(createStyles);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  const strength = showStrength ? passwordStrength(value) : null;
  const barColor =
    strength?.score === 3
      ? colors.green
      : strength?.score === 2
        ? colors.warning
        : colors.danger;

  return (
    <View style={s.group}>
      <Text style={commonStyles.fieldLabel}>
        {label}
        {required ? <RequiredMark /> : null}
      </Text>
      <View
        style={[
          s.control,
          focused && s.controlFocused,
          !!error && s.controlError,
        ]}
      >
        <TextInput
          ref={inputRef}
          accessibilityLabel={label}
          value={value}
          onChangeText={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          secureTextEntry={hidden}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={autoComplete}
          textContentType={
            textContentType ??
            (autoComplete === "new-password" ? "newPassword" : "password")
          }
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          maxLength={maxLength}
          style={s.input}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            hidden ? "Mostrar contraseña" : "Ocultar contraseña"
          }
          hitSlop={10}
          onPress={() => setHidden((prev) => !prev)}
          style={s.toggle}
        >
          <Icon
            name={hidden ? "eye-outline" : "eye-off-outline"}
            size={20}
            color={colors.secondary}
          />
        </Pressable>
      </View>
      {showStrength && (
        <View style={s.strengthRow}>
          <View style={s.bars}>
            {[1, 2, 3].map((step) => (
              <View
                key={step}
                style={[
                  s.bar,
                  strength &&
                    strength.score >= step && { backgroundColor: barColor },
                ]}
              />
            ))}
          </View>
          <Text
            style={[
              s.strengthLabel,
              {
                color:
                  strength && strength.score > 0 ? barColor : colors.muted,
              },
            ]}
          >
            {strength && strength.score > 0 ? strength.label : "Seguridad"}
          </Text>
        </View>
      )}
      <FieldError message={error} />
    </View>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    group: { gap: 7 },
    control: {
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
    controlFocused: { borderColor: C.accent, backgroundColor: C.surface },
    controlError: { borderColor: C.danger, backgroundColor: C.dangerSoft },
    input: {
      flex: 1,
      fontSize: 16,
      color: C.dark,
      paddingVertical: 13,
      minWidth: 0,
      outlineWidth: 0,
    },
    toggle: { padding: 4 },
    strengthRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      minHeight: 18,
    },
    bars: { flex: 1, flexDirection: "row", gap: 6 },
    bar: {
      flex: 1,
      height: 4,
      borderRadius: 999,
      backgroundColor: C.wash,
    },
    strengthLabel: {
      fontSize: 12,
      fontWeight: "600",
      minWidth: 64,
      textAlign: "right",
    },
  });
