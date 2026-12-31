import Constants from "expo-constants";
import { Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import {
  useCommonStyles,
  useThemedStyles,
} from "../state/ThemeProvider";
import type { ThemeColors } from "../theme";

const SUPPORT_EMAIL = "soporte@aparta.app";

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
  const version = Constants.expoConfig?.version ?? "1.0.0";

  const openSupport = () => {
    void Linking.openURL(
      `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Soporte Aparta")}`,
    );
  };

  return (
    <>
      {steps.map((step) => (
        <View key={step.title} style={s.card}>
          <Text style={commonStyles.sectionHeading}>{step.title}</Text>
          <Text style={commonStyles.body}>{step.body}</Text>
        </View>
      ))}
      <View style={s.card}>
        <Text style={commonStyles.sectionHeading}>Contacto y soporte</Text>
        <Text style={commonStyles.body}>
          ¿Necesitas ayuda con tu cuenta o tienes algún problema? Escríbenos y
          te responderemos pronto.
        </Text>
        <Pressable
          accessibilityRole="link"
          onPress={openSupport}
          style={({ pressed }) => [s.contactBtn, pressed && s.contactPressed]}
        >
          <Text style={s.contactText}>{SUPPORT_EMAIL}</Text>
        </Pressable>
      </View>
      <Text style={s.version}>Aparta · Versión {version}</Text>
    </>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    card: {
      gap: 6,
      backgroundColor: C.surface,
      borderRadius: 14,
      padding: 16,
    },
    contactBtn: {
      alignSelf: "flex-start",
      marginTop: 6,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 10,
      backgroundColor: C.accentSolid,
    },
    contactPressed: {
      opacity: 0.8,
    },
    contactText: {
      fontSize: 15,
      fontWeight: "600",
      color: C.accentInk,
    },
    version: {
      fontSize: 13,
      color: C.secondary,
      textAlign: "center",
      marginTop: 4,
    },
  });
