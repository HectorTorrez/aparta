import { Platform, StyleSheet, Text, View } from "react-native";
import { Icon, type IconName } from "../components/ui";
import {
  useCommonStyles,
  useThemeColors,
  useThemedStyles,
} from "../state/ThemeProvider";
import type { ThemeColors } from "../theme";

const BIOMETRIC_ACCOUNT_HINT = Platform.select({
  ios: "Puedes activar Face ID o Touch ID en Mi negocio para entrar más rápido.",
  android:
    "Puedes activar tu huella digital o desbloqueo facial en Mi negocio para entrar más rápido.",
  default: "",
});

const steps: Array<{ icon: IconName; title: string; body: string }> = [
  {
    icon: "pricetag-outline",
    title: "Catálogo con stock",
    body: "Agrega productos con foto, precio y disponibilidad (pieza única o varias unidades). Puedes reabastecer o eliminar desde el menú de cada tarjeta.",
  },
  {
    icon: "wallet-outline",
    title: "Apartados y abonos",
    body: "Crea un apartado en segundos eligiendo producto, cliente, abono inicial y fecha de entrega. Cada abono actualiza el progreso y el saldo pendiente.",
  },
  {
    icon: "logo-whatsapp",
    title: "WhatsApp y enlace público",
    body: "Envía recordatorios directos por WhatsApp o comparte un enlace web para que tu cliente consulte su historial de pagos en cualquier momento.",
  },
  {
    icon: "shield-checkmark-outline",
    title: "Cuenta segura y sincronizada",
    body: `Tus productos y apartados se guardan en tu cuenta. ${BIOMETRIC_ACCOUNT_HINT}`.trim(),
  },
];

export function HelpContent() {
  const colors = useThemeColors();
  const commonStyles = useCommonStyles();
  const s = useThemedStyles(createStyles);
  return (
    <>
      {steps.map((step) => (
        <View key={step.title} style={s.card}>
          <View style={s.iconWrap}>
            <Icon name={step.icon} size={20} color={colors.accent} />
          </View>
          <View style={s.flex}>
            <Text style={commonStyles.sectionHeading}>{step.title}</Text>
            <Text style={commonStyles.body}>{step.body}</Text>
          </View>
        </View>
      ))}
    </>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    card: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 14,
      backgroundColor: C.surface,
      borderRadius: 14,
      padding: 16,
    },
    iconWrap: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: C.accentSoft,
      alignItems: "center",
      justifyContent: "center",
    },
    flex: { flex: 1, gap: 4, minWidth: 0 },
  });
