import { View, Text, TextInput, StyleSheet } from "react-native";
import { commonStyles, C } from "../../theme";
import { formatSalvadorPhone, salvadorLocalDigits } from "../../utils/phone";
export function PhoneField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <View style={s.group}>
      <Text style={commonStyles.fieldLabel}>WhatsApp (opcional)</Text>
      <View style={s.control}>
        <Text style={s.prefix}>+503</Text>
        <View style={s.divider} />
        <TextInput
          accessibilityLabel="WhatsApp de El Salvador, ocho dígitos"
          value={formatSalvadorPhone(value)}
          onChangeText={(text) => onChange(salvadorLocalDigits(text))}
          placeholder="7000 0000"
          placeholderTextColor="#aaa9b5"
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          autoComplete="tel-national"
          autoCorrect={false}
          style={s.input}
        />
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  group: { gap: 8 },
  control: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e8e2ee",
    borderRadius: 14,
    backgroundColor: "#fff",
    minHeight: 54,
    paddingHorizontal: 16,
  },
  prefix: { fontSize: 17, color: C.dark, fontWeight: "500" },
  divider: {
    width: 1,
    height: 22,
    backgroundColor: "#e8e2ee",
    marginHorizontal: 14,
  },
  input: {
    flex: 1,
    fontSize: 17,
    color: "#665973",
    paddingVertical: 15,
    minWidth: 0,
  },
});
