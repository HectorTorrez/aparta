import { commonStyles } from "@/theme";
import { StyleSheet, Text } from "react-native";

export function Footer() {
  return <Text style={s.footerText}>Cuentas claras, clientes felices. ✧</Text>;
}
const s = StyleSheet.create({ ...commonStyles });
