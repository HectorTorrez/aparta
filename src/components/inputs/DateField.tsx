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
import { formatLocalDate, today } from "../../utils/dates";
import type { DateFieldProps } from "./DateField.types";
const displayFormatter = new Intl.DateTimeFormat("es-SV", {
  day: "numeric",
  month: "long",
  year: "numeric",
});
export function DateField({ value, onChange }: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(
    () => new Date(`${value || today()}T12:00:00`),
  );
  const minimumDate = new Date(`${today()}T00:00:00`);
  const showPicker = () => {
    Keyboard.dismiss();
    const selected = new Date(`${value || today()}T12:00:00`);
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: selected,
        minimumDate,
        mode: "date",
        positiveButton: { label: "Aceptar" },
        negativeButton: { label: "Cancelar" },
        onChange: (event, date) => {
          if (event.type === "set" && date) onChange(formatLocalDate(date));
        },
      });
      return;
    }
    setDraft(selected);
    setOpen(true);
  };
  return (
    <View style={s.group}>
      <Text style={commonStyles.fieldLabel}>Fecha de entrega (opcional)</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          value
            ? `Fecha de entrega: ${displayFormatter.format(new Date(`${value}T12:00:00`))}`
            : "Elegir fecha de entrega"
        }
        accessibilityState={{ expanded: open }}
        onPress={showPicker}
        style={({ pressed }) => [s.control, { opacity: pressed ? 0.6 : 1 }]}
      >
        <Icon name="calendar-outline" color={C.purple} />
        <Text style={[s.value, !value && s.placeholder]}>
          {value
            ? displayFormatter.format(new Date(`${value}T12:00:00`))
            : "Elegir fecha"}
        </Text>
        <Icon name="chevron-down" size={16} />
      </Pressable>
      {open && (
        <View style={s.calendar}>
          <DateTimePicker
            value={draft}
            mode="date"
            display="inline"
            minimumDate={minimumDate}
            locale="es-SV"
            themeVariant="light"
            accentColor={C.purple}
            onChange={(_, date) => {
              if (date) setDraft(date);
            }}
          />
          <View style={s.actions}>
            <Btn label="Cancelar" secondary onPress={() => setOpen(false)} />
            <Btn
              label="Listo"
              onPress={() => {
                onChange(formatLocalDate(draft));
                setOpen(false);
              }}
            />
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
    borderColor: "#e8e2ee",
    borderRadius: 14,
    backgroundColor: "#fff",
    minHeight: 54,
    padding: 16,
  },
  value: { flex: 1, fontSize: 17, color: "#665973" },
  placeholder: { color: "#aaa9b5" },
  calendar: { backgroundColor: "#fff", borderRadius: 16, padding: 10 },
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
  clearText: { fontSize: 14, color: C.purple },
});
