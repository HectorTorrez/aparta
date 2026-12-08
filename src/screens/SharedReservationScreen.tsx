import { useSyncExternalStore } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Icon } from "../components/ui";
import { parseSnapshot } from "../domain/clientSnapshot";
import { useThemeColors, useThemedStyles } from "../state/ThemeProvider";
import type { ThemeColors } from "../theme";
import { ClientView } from "./ClientView";

function subscribe(listener: () => void) {
  if (Platform.OS !== "web") return () => {};
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}
function getHash() {
  return Platform.OS === "web" ? window.location.hash : "";
}
function getServerHash() {
  return "";
}
export function SharedReservationScreen() {
  const colors = useThemeColors();
  const s = useThemedStyles(createStyles);
  const hash = useSyncExternalStore(subscribe, getHash, getServerHash);
  const snapshot = parseSnapshot(hash);
  if (snapshot) return <ClientView publicView={snapshot} />;
  return (
    <SafeAreaView style={s.root}>
      <View style={s.error}>
        <Icon name="link-outline" size={40} color={colors.accent} />
        <Text style={s.title}>
          {hash ? "Este enlace no es válido" : "Consulta tu apartado"}
        </Text>
        <Text style={s.body}>
          Pide a tu vendedor el enlace completo de tu apartado para ver el
          producto, los abonos y el saldo.
        </Text>
      </View>
    </SafeAreaView>
  );
}
const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: C.bg,
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
    },
    error: {
      width: "100%",
      maxWidth: 480,
      backgroundColor: C.surface,
      borderRadius: 22,
      padding: 32,
      gap: 20,
      alignItems: "center",
    },
    title: {
      fontSize: 24,
      fontWeight: "600",
      color: C.dark,
      textAlign: "center",
    },
    body: {
      fontSize: 16,
      color: C.secondary,
      lineHeight: 24,
      textAlign: "center",
    },
  });
