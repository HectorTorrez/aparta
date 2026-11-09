import { Pressable, Text, View, StyleSheet } from "react-native";
import { C, commonStyles } from "../../theme";
import { today } from "../../utils/dates";
import type { DateFieldProps } from "./DateField.types";
export function DateField({ value, onChange }: DateFieldProps) {
  return (
    <View style={s.group}>
      <Text style={commonStyles.fieldLabel}>Fecha de entrega (opcional)</Text>
      <input
        aria-label="Fecha de entrega"
        type="date"
        lang="es-SV"
        value={value}
        min={today()}
        onChange={(event) => onChange(event.target.value)}
        style={{
          boxSizing: "border-box",
          width: "100%",
          minHeight: 54,
          padding: 16,
          fontFamily: "inherit",
          fontSize: 17,
          color: "#665973",
          backgroundColor: "#fff",
          border: "1px solid #e8e2ee",
          borderRadius: 14,
        }}
      />
      {value && (
        <Pressable
          accessibilityRole="button"
          onPress={() => onChange("")}
          style={s.clear}
        >
          <Text style={s.clearText}>Quitar fecha</Text>
        </Pressable>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  group: { gap: 8 },
  clear: {
    minHeight: 44,
    alignSelf: "flex-end",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  clearText: { fontSize: 14, color: C.purple },
});
