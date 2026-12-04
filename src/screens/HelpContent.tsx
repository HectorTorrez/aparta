import { StyleSheet, Text, View } from "react-native";
import { Icon, type IconName } from "../components/ui";
import { C, cardElevation, commonStyles } from "../theme";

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
    body: "Tus productos y apartados se guardan en tu cuenta. Puedes activar Face ID o Huella digital en Mi negocio para entrar más rápido.",
  },
];

export function HelpContent() {
  return (
    <>
      {steps.map((step) => (
        <View key={step.title} style={s.card}>
          <View style={s.iconWrap}>
            <Icon name={step.icon} size={20} color={C.accent} />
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

const s = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    backgroundColor: C.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
    ...cardElevation,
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
