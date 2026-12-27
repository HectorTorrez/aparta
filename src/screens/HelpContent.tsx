import { Platform, StyleSheet, Text, View } from "react-native";
import {
  useCommonStyles,
  useThemedStyles,
} from "../state/ThemeProvider";
import type { ThemeColors } from "../theme";

const BIOMETRIC_ACCOUNT_HINT = Platform.select({
  ios: "Puedes activar Face ID o Touch ID en Cuenta para entrar más rápido.",
  android:
    "Puedes activar tu huella digital o desbloqueo facial en Cuenta para entrar más rápido.",
  default: "",
});

const steps: Array<{ title: string; body: string }> = [
  {
    title: "Productos",
    body: "Agrega productos con foto y precio. Toca un producto para cambiar cuántos hay disponibles, apartarlo o eliminarlo.",
  },
  {
    title: "Apartados y abonos",
    body: "Crea un apartado con el producto, el cliente, el anticipo y la fecha de entrega. Cada abono actualiza el saldo.",
  },
  {
    title: "WhatsApp",
    body: "Abre un apartado y toca WhatsApp o Compartir saldo y enlace. Tu cliente recibe el saldo y un enlace para consultar sus abonos. En Cuenta puedes ponerle tu logo, tu color y un mensaje.",
  },
  {
    title: "Tu cuenta",
    body: `Tus productos y apartados se guardan en tu cuenta. ${BIOMETRIC_ACCOUNT_HINT}`.trim(),
  },
];

export function HelpContent() {
  const commonStyles = useCommonStyles();
  const s = useThemedStyles(createStyles);
  return (
    <>
      {steps.map((step) => (
        <View key={step.title} style={s.card}>
          <Text style={commonStyles.sectionHeading}>{step.title}</Text>
          <Text style={commonStyles.body}>{step.body}</Text>
        </View>
      ))}
    </>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    card: {
      gap: 4,
      backgroundColor: C.surface,
      borderRadius: 14,
      padding: 16,
    },
  });
