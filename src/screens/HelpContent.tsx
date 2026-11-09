import { Text, View } from "react-native";
import { commonStyles as s } from "../theme";
const steps = [
  {
    title: "Productos",
    body: "Registra el nombre, la foto y el precio de lo que vendes.",
  },
  {
    title: "Apartados",
    body: "Selecciona un producto y agrega el cliente, el primer abono y la fecha de entrega.",
  },
  {
    title: "Abonos y entregas",
    body: "Abre un apartado para registrar un pago. Cuando esté pagado, puedes marcarlo como entregado.",
  },
  {
    title: "Compartir",
    body: "El enlace permite consultar el producto, los abonos y el saldo desde una página web. Comparte un enlace nuevo después de cada pago.",
  },
];
export function HelpContent() {
  return (
    <>
      {steps.map((step) => (
        <View key={step.title} style={{ gap: 8 }}>
          <Text style={s.sectionHeading}>{step.title}</Text>
          <Text style={s.body}>{step.body}</Text>
        </View>
      ))}
      <Text style={s.smallLabel}>
        Versión local. Los datos se guardan en este dispositivo y los enlaces
        muestran una copia del saldo al compartirlos.
      </Text>
    </>
  );
}
