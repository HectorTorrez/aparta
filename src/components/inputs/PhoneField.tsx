import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { C, commonStyles } from "../../theme";
import { formatSalvadorPhone, salvadorLocalDigits } from "../../utils/phone";
import { FieldError, Icon } from "../ui";

export function PhoneField({
  value,
  onChange,
  error,
  onBlur,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  onBlur?: () => void;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={s.group}>
      <View style={s.labelRow}>
        <Text style={commonStyles.fieldLabel}>WhatsApp</Text>
        <Text style={s.optionalTag}>Opcional</Text>
      </View>
      <View
        style={[
          s.control,
          focused && s.controlFocused,
          !!error && s.controlError,
        ]}
      >
        <Text style={s.prefix}>+503</Text>
        <View style={s.divider} />
        <TextInput
          accessibilityLabel="WhatsApp de El Salvador, ocho dígitos"
          value={formatSalvadorPhone(value)}
          maxLength={9}
          onChangeText={(text) => onChange(salvadorLocalDigits(text))}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          placeholder="7000 0000"
          placeholderTextColor={C.muted}
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          autoComplete="tel-national"
          autoCorrect={false}
          style={s.input}
        />
        <View style={s.clearSlot}>
          {value.length > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Limpiar teléfono"
              hitSlop={10}
              onPress={() => onChange("")}
              style={s.clearButton}
            >
              <Icon name="close-circle" size={18} color={C.muted} />
            </Pressable>
          )}
        </View>
      </View>
      {error ? (
        <FieldError message={error} />
      ) : (
        <Text style={commonStyles.smallLabel}>
          8 dígitos, sin incluir +503.
        </Text>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  group: { gap: 7 },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  optionalTag: { fontSize: 12, color: C.muted, fontWeight: "500" },
  control: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: C.border,
    borderRadius: 12,
    backgroundColor: C.surface,
    minHeight: 52,
    paddingHorizontal: 14,
  },
  controlFocused: { borderColor: C.accent, backgroundColor: C.surface },
  controlError: { borderColor: C.danger, backgroundColor: C.dangerSoft },
  prefix: { fontSize: 16, color: C.dark, fontWeight: "600" },
  divider: {
    width: 1,
    height: 22,
    backgroundColor: C.border,
    marginHorizontal: 12,
  },
  input: {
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
});
