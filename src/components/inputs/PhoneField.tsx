import { View, Text, TextInput, StyleSheet } from "react-native";
import { commonStyles, C } from "../../theme";
import { salvadorLocalDigits } from "../../utils/phone";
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
          value={value}
          maxLength={8}
          onChangeText={(text) => onChange(salvadorLocalDigits(text))}
          placeholder="70000000"
          placeholderTextColor="#96998D"
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          autoComplete="tel-national"
          autoCorrect={false}
          style={s.input}
        />
      </View>
      <Text style={commonStyles.smallLabel}>8 dígitos, sin incluir +503.</Text>
    </View>
  );
}
const s = StyleSheet.create({
  group: { gap: 8 },
  control: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#DADCD2",
    borderRadius: 8,
    backgroundColor: "#fff",
    minHeight: 54,
    paddingHorizontal: 16,
  },
  prefix: { fontSize: 17, color: C.dark, fontWeight: "500" },
  divider: {
    width: 1,
    height: 22,
    backgroundColor: "#DADCD2",
    marginHorizontal: 14,
  },
  input: {
    flex: 1,
    fontSize: 17,
    color: "#30332B",
    paddingVertical: 15,
    minWidth: 0,
  },
});
