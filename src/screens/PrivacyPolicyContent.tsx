import { StyleSheet, Text, View } from "react-native";
import {
  useCommonStyles,
  useThemedStyles,
} from "../state/ThemeProvider";
import type { ThemeColors } from "../theme";
const sections: readonly { title: string; body: string }[] = [
  {
    title: "Datos que recopilamos",
    body: "Guardamos tu identificador de cuenta, tu nombre, el nombre de tu negocio, tu correo electrónico y los datos que registras en Aparta (productos, fotos, clientes y sus números de teléfono, apartados y abonos) únicamente para operar tu cuenta.",
  },
  {
    title: "Cámara y galería",
    body: "Solo accedemos a tu cámara o fotos cuando eliges agregar o actualizar la imagen de un producto. No accedemos a tu galería en segundo plano.",
  },
  {
    title: "Face ID y biometría",
    body: "Si activas el acceso biométrico, la verificación ocurre únicamente en tu dispositivo mediante el sistema operativo. Aparta nunca recibe ni almacena tus datos biométricos.",
  },
  {
    title: "Sin rastreo ni venta de datos",
    body: "No vendemos tu información ni la compartimos con redes publicitarias ni corredores de datos.",
  },
  {
    title: "Eliminación de cuenta",
    body: "Puedes eliminar permanentemente tu cuenta y todos tus registros en cualquier momento con la opción Eliminar cuenta, en la pantalla Cuenta. La eliminación borra de inmediato tu perfil, productos, fotos, clientes, apartados, sesiones activas y revoca el acceso con Apple si iniciaste sesión con ese método.",
  },
  {
    title: "Contacto",
    body: "Si tienes dudas sobre el tratamiento de tus datos o sobre esta política, escríbenos a soporte@aparta.app.",
  },
];

export function PrivacyPolicyContent() {
  const commonStyles = useCommonStyles();
  const s = useThemedStyles(createStyles);
  return (
    <>
      <Text style={s.updated}>Última actualización: diciembre de 2026</Text>
      {sections.map((section) => (
        <View key={section.title} style={s.card}>
          <Text style={commonStyles.sectionHeading}>{section.title}</Text>
          <Text style={commonStyles.body}>{section.body}</Text>
        </View>
      ))}
    </>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    updated: {
      fontSize: 13,
      color: C.secondary,
      paddingHorizontal: 4,
    },
    card: {
      gap: 4,
      backgroundColor: C.surface,
      borderRadius: 14,
      padding: 16,
    },
  });
