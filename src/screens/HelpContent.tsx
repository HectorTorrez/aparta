import { Icon } from "@/components/ui";
import { C, commonStyles } from "@/theme";
import { StyleSheet, Text, View } from "react-native";

export function HelpContent() {
  return (
    <>
      <View style={s.helpHero}>
        <Icon name="heart-outline" size={34} color={C.purple} />
        <Text style={s.sectionHeading}>Tu negocio, paso a paso.</Text>
      </View>
      {[
        {
          title: "1. Dale vida a tu catálogo",
          body: "Agrega tus productos con su precio y una foto desde la sección Productos.",
        },
        {
          title: "2. Crea un apartado",
          body: "Elige un producto, escribe el nombre del cliente y registra su primer abono.",
        },
        {
          title: "3. Cada abono cuenta",
          body: "Abre un apartado para registrar pagos. El saldo se calcula por ti.",
        },
        {
          title: "4. Comparte la tranquilidad",
          body: "Copia el enlace del apartado y envíalo por WhatsApp. Tu cliente verá una copia del saldo sin instalar nada.",
        },
      ].map((step) => (
        <View key={step.title} style={{ gap: 8 }}>
          <Text style={s.itemTitle}>{step.title}</Text>
          <Text style={s.body}>{step.body}</Text>
        </View>
      ))}
      <View style={s.helpNotice}>
        <Icon name="information-circle-outline" size={21} color={C.purple} />
        <Text style={[s.body, { flex: 1 }]}>
          Versión local con datos de ejemplo. Los datos se guardan en este
          dispositivo. Los enlaces son copias del saldo, no se actualizan
          automáticamente.
        </Text>
      </View>
    </>
  );
}
const s = StyleSheet.create({
  ...commonStyles,
  helpHero: { gap: 15, alignItems: "center", paddingVertical: 15 },
  helpNotice: {
    backgroundColor: "#f7f3fd",
    borderRadius: 9,
    padding: 15,
    flexDirection: "row",
    gap: 10,
  },
});
