import { useState } from "react";
import {
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import { Btn, Icon } from "../ui";
import { C, commonStyles } from "../../theme";
import {
  atLocalNoon,
  formatLocalDate,
  longDateLabel,
  today,
} from "../../utils/dates";
import type { DateFieldProps } from "./DateField.types";
export function DateField({ value, onChange }: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() =>
    atLocalNoon(value || today()),
  );
  const minimumDate = new Date(`${today()}T00:00:00`);
  const label = value ? longDateLabel(value) : "";
  const showPicker = () => {
    Keyboard.dismiss();
    const selected = atLocalNoon(value || today());
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: selected,
        minimumDate,
        mode: "date",
        positiveButton: { label: "Aceptar" },
        negativeButton: { label: "Cancelar" },
        onValueChange: (_, date) => onChange(formatLocalDate(date)),
      });
      return;
    }
    setSelectedDate(selected);
    setOpen(true);
  };
  return (
    <View style={s.group}>
      <Text style={commonStyles.fieldLabel}>Fecha de entrega (opcional)</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          value ? `Fecha de entrega: ${label}` : "Elegir fecha de entrega"
        }
        accessibilityState={{ expanded: open }}
        onPress={showPicker}
        style={({ pressed }) => [s.control, { opacity: pressed ? 0.6 : 1 }]}
      >
        <Icon name="calendar-outline" color={C.accent} />
        <Text style={[s.value, !value && s.placeholder]}>
          {label || "Elegir fecha"}
        </Text>
        <Icon name="chevron-down" size={16} />
      </Pressable>
      {open && (
        <View style={s.calendar}>
          <DateTimePicker
            value={selectedDate}
            mode="date"
            display="inline"
            minimumDate={minimumDate}
            locale="es-SV"
            themeVariant="light"
            accentColor={C.accent}
            onValueChange={(_, date) => {
              onChange(formatLocalDate(date));
              setOpen(false);
            }}
          />
          <View style={s.actions}>
            <Btn label="Cancelar" secondary onPress={() => setOpen(false)} />
          </View>
        </View>
      )}
      {value && !open && (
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
  control: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "#DADCD2",
    borderRadius: 8,
    backgroundColor: "#fff",
    minHeight: 54,
    padding: 16,
  },
  value: { flex: 1, fontSize: 17, color: "#30332B" },
  placeholder: { color: "#96998D" },
  calendar: { backgroundColor: "#fff", borderRadius: 8, padding: 10 },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 12,
    paddingTop: 10,
  },
  clear: {
    minHeight: 44,
    alignSelf: "flex-end",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  clearText: { fontSize: 14, color: C.accent },
});
