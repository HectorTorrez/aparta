import { StyleSheet, Text, View } from "react-native";
import { Icon, type IconName } from "../components/ui";
import {
  useCommonStyles,
  useThemeColors,
  useThemedStyles,
} from "../state/ThemeProvider";
import type { ThemeColors } from "../theme";

const sections: Array<{ icon: IconName; title: string; body: string }> = [
  {
    icon: "person-outline",
    title: "Datos que recopilamos",
    body: "Guardamos tu nombre, el nombre de tu negocio, tu correo electrónico y los datos que registras en Aparta (productos, clientes, apartados y abonos) únicamente para operar tu cuenta.",
  },
  {
    icon: "camera-outline",
    title: "Cámara y galería",
    body: "Solo accedemos a tu cámara o fotos cuando eliges agregar o actualizar la imagen de un producto. No accedemos a tu galería en segundo plano.",
  },
  {
    icon: "finger-print-outline",
    title: "Face ID y biometría",
    body: "Si activas el acceso biométrico, la verificación ocurre únicamente en tu dispositivo mediante el sistema operativo. Aparta nunca recibe ni almacena tus datos biométricos.",
  },
  {
    icon: "shield-checkmark-outline",
    title: "Sin rastreo ni venta de datos",
    body: "No vendemos tu información ni la compartimos con redes publicitarias ni corredores de datos.",
  },
  {
    icon: "trash-outline",
    title: "Eliminación de cuenta",
    body: "Puedes eliminar permanentemente tu cuenta y todos tus registros en cualquier momento desde Cuenta → Eliminar cuenta. La eliminación borra tu perfil, productos, clientes, apartados y sesiones activas.",
  },
];

export function PrivacyPolicyContent() {
  const colors = useThemeColors();
  const commonStyles = useCommonStyles();
  const s = useThemedStyles(createStyles);
  return (
    <>
      {sections.map((section) => (
        <View key={section.title} style={s.card}>
          <View style={s.iconWrap}>
            <Icon name={section.icon} size={20} color={colors.accent} />
          </View>
          <View style={s.flex}>
            <Text style={commonStyles.sectionHeading}>{section.title}</Text>
            <Text style={commonStyles.body}>{section.body}</Text>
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
